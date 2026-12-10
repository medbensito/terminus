//! TERMINUS : une fenêtre, deux vues web.
//!
//! - `library` : la bibliothèque (écran local). Plein écran quand aucune app
//!   n'est ouverte, réduite à la barre « Bibliothèque » (BAR px) sinon.
//! - `app-N` : l'app lancée (NEXUS, OPTIMUS…), chargée depuis son adresse,
//!   sous la barre. Aucun droit sur TERMINUS (voir capabilities/default.json).
//!
//! Pas d'iframe : les cookies de connexion des apps y seraient des cookies
//! tiers. Chaque app tourne dans une vraie vue web, qui garde ses cookies et
//! son stockage dans le dossier de données de TERMINUS (sessions gardées).

use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Mutex;

use tauri::webview::WebviewBuilder;
use tauri::window::WindowBuilder;
use tauri::{AppHandle, LogicalPosition, LogicalSize, Manager, Url, WebviewUrl, Window, WindowEvent};

/// Hauteur de la barre « Bibliothèque » quand une app est ouverte (px logiques).
const BAR: f64 = 44.0;

#[derive(Default)]
struct Running {
    /// Étiquette de la vue web de l'app ouverte, s'il y en a une.
    label: Mutex<Option<String>>,
    counter: AtomicU32,
}

fn logical_inner(window: &Window) -> (f64, f64) {
    let scale = window.scale_factor().unwrap_or(1.0);
    match window.inner_size() {
        Ok(size) => {
            let l = size.to_logical::<f64>(scale);
            (l.width, l.height)
        }
        Err(_) => (1280.0, 800.0),
    }
}

/// Replace les deux vues web selon la taille de la fenêtre.
fn relayout(app: &AppHandle) {
    let Some(window) = app.get_window("main") else { return };
    let (w, h) = logical_inner(&window);
    let label = app.state::<Running>().label.lock().unwrap().clone();

    if let Some(lib) = app.get_webview("library") {
        let lib_h = if label.is_some() { BAR } else { h };
        let _ = lib.set_position(LogicalPosition::new(0.0, 0.0));
        let _ = lib.set_size(LogicalSize::new(w, lib_h));
    }
    if let Some(label) = label {
        if let Some(view) = app.get_webview(&label) {
            let _ = view.set_position(LogicalPosition::new(0.0, BAR));
            let _ = view.set_size(LogicalSize::new(w, (h - BAR).max(0.0)));
        }
    }
}

fn close_current(app: &AppHandle) {
    let old = app.state::<Running>().label.lock().unwrap().take();
    if let Some(old) = old {
        if let Some(view) = app.get_webview(&old) {
            let _ = view.close();
        }
    }
}

/// Ouvre une app dans la fenêtre, sous la barre « Bibliothèque ».
/// Async : sous Windows, créer une vue web depuis une commande synchrone
/// peut bloquer la fenêtre.
#[tauri::command]
async fn open_app(app: AppHandle, url: String) -> Result<(), String> {
    let parsed = Url::parse(url.trim()).map_err(|_| "Adresse invalide.".to_string())?;
    if parsed.scheme() != "https" && parsed.scheme() != "http" {
        return Err("L'adresse doit commencer par https://".into());
    }
    let window = app
        .get_window("main")
        .ok_or_else(|| "Fenêtre introuvable.".to_string())?;

    close_current(&app);

    let state = app.state::<Running>();
    let n = state.counter.fetch_add(1, Ordering::SeqCst);
    let label = format!("app-{n}");
    let allowed = parsed.origin().ascii_serialization();

    // Liens vers un autre site (CarrierWeb, Cloudflare…) : ouverts dans le
    // navigateur de Windows, l'app reste où elle est.
    let builder = WebviewBuilder::new(&label, WebviewUrl::External(parsed)).on_navigation(
        move |target| {
            let scheme = target.scheme();
            if scheme == "about" || scheme == "blob" || scheme == "data" {
                return true;
            }
            if target.origin().ascii_serialization() == allowed {
                return true;
            }
            if scheme == "http" || scheme == "https" || scheme == "mailto" || scheme == "tel" {
                let _ = tauri_plugin_opener::open_url(target.as_str(), None::<&str>);
            }
            false
        },
    );

    let (w, h) = logical_inner(&window);
    *state.label.lock().unwrap() = Some(label.clone());
    if let Err(e) = window.add_child(
        builder,
        LogicalPosition::new(0.0, BAR),
        LogicalSize::new(w, (h - BAR).max(0.0)),
    ) {
        *state.label.lock().unwrap() = None;
        relayout(&app);
        return Err(format!("Impossible d'ouvrir l'app : {e}"));
    }
    relayout(&app);
    Ok(())
}

/// Ferme l'app ouverte et rend toute la fenêtre à la bibliothèque.
#[tauri::command]
async fn close_app(app: AppHandle) -> Result<(), String> {
    close_current(&app);
    relayout(&app);
    Ok(())
}

/// Recharge l'app ouverte (bouton « Recharger » de la barre).
#[tauri::command]
async fn reload_app(app: AppHandle) -> Result<(), String> {
    let label = app.state::<Running>().label.lock().unwrap().clone();
    if let Some(view) = label.and_then(|l| app.get_webview(&l)) {
        view.eval("location.reload()").map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Réponse brute d'un appel à NEXUS, rendue à la bibliothèque.
#[derive(serde::Serialize)]
struct NexusReply {
    status: u16,
    body: String,
}

/// Appel au serveur de NEXUS pour l'écran Aujourd'hui.
/// Fait côté Rust : la page locale de TERMINUS ne peut pas appeler NEXUS directement
/// (règles CORS du navigateur). Seules deux routes sont permises : connexion et planning du jour.
#[tauri::command]
async fn nexus_call(
    base: String,
    method: String,
    path: String,
    code: Option<String>,
    body: Option<String>,
) -> Result<NexusReply, String> {
    let allowed = matches!(
        (method.as_str(), path.as_str()),
        ("GET", "/api/login") | ("POST", "/api/login") | ("GET", "/api/planning")
    );
    if !allowed {
        return Err("Appel non permis.".into());
    }
    let base = Url::parse(base.trim()).map_err(|_| "Adresse de NEXUS invalide.".to_string())?;
    if base.scheme() != "https" && base.scheme() != "http" {
        return Err("Adresse de NEXUS invalide.".into());
    }
    let url = base.join(&path).map_err(|_| "Adresse de NEXUS invalide.".to_string())?;

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(12))
        .user_agent(concat!("TERMINUS/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|e| e.to_string())?;
    let mut request = if method == "POST" { client.post(url) } else { client.get(url) };
    if let Some(code) = code.filter(|c| !c.trim().is_empty()) {
        request = request.header("X-Nexus-Access-Code", code.trim());
    }
    if let Some(body) = body {
        request = request.header("Content-Type", "application/json").body(body);
    }
    let response = request.send().await.map_err(|_| "offline".to_string())?;
    let status = response.status().as_u16();
    let body = response.text().await.map_err(|_| "offline".to_string())?;
    Ok(NexusReply { status, body })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(Running::default())
        .invoke_handler(tauri::generate_handler![open_app, close_app, reload_app, nexus_call])
        .setup(|app| {
            let window = WindowBuilder::new(app, "main")
                .title("TERMINUS")
                .inner_size(1280.0, 800.0)
                .min_inner_size(900.0, 600.0)
                .center()
                .build()?;
            let (w, h) = logical_inner(&window);
            window.add_child(
                WebviewBuilder::new("library", WebviewUrl::App("index.html".into())),
                LogicalPosition::new(0.0, 0.0),
                LogicalSize::new(w, h),
            )?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if matches!(event, WindowEvent::Resized(_) | WindowEvent::ScaleFactorChanged { .. }) {
                relayout(window.app_handle());
            }
        })
        .run(tauri::generate_context!())
        .expect("TERMINUS n'a pas pu démarrer");
}
