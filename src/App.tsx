import { useCallback, useEffect, useRef, useState } from "react";
import { AppEntry, loadApps, loadLast, normalizeUrl, saveLast, saveUrl } from "./apps";
import { closeApp, openApp, reloadApp } from "./tauri";

type Settings = { id: string; launchAfter: boolean } | null;

export default function App() {
  const [apps, setApps] = useState<AppEntry[]>(() => loadApps());
  const [selId, setSelId] = useState<string>(() => {
    const last = loadLast();
    return loadApps().some((a) => a.id === last) ? last : "nexus";
  });
  const [running, setRunning] = useState<AppEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [settings, setSettings] = useState<Settings>(null);

  const current = apps.find((a) => a.id === selId) ?? apps[0];

  const pick = (id: string) => {
    setSelId(id);
    saveLast(id);
    setError("");
  };

  const launch = useCallback(
    async (app: AppEntry) => {
      if (!app.url) {
        setSettings({ id: app.id, launchAfter: true });
        return;
      }
      setBusy(true);
      setError("");
      try {
        await openApp(app.url);
        setRunning(app);
      } catch (e) {
        setError(typeof e === "string" ? e : "Impossible d'ouvrir l'app.");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const back = async () => {
    await closeApp().catch(() => undefined);
    setRunning(null);
  };

  const saveSettings = (id: string, url: string, launchAfter: boolean) => {
    saveUrl(id, url);
    const next = loadApps();
    setApps(next);
    setSettings(null);
    const app = next.find((a) => a.id === id);
    if (launchAfter && app && app.url) void launch(app);
  };

  // App lancée : la bibliothèque n'est plus que la barre du haut.
  if (running) {
    return (
      <div className="runbar">
        <button className="ghost" onClick={back}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Bibliothèque
        </button>
        <span className="sep" aria-hidden="true" />
        <span className="dot" style={{ background: running.color }} aria-hidden="true" />
        <span className="runname">{running.name}</span>
        <button className="ghost icon" onClick={() => void reloadApp()} aria-label={`Recharger ${running.name}`} title="Recharger">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
          </svg>
        </button>
        <span className="brand small">TERMINUS</span>
      </div>
    );
  }

  const available = Boolean(current.url);
  const soon = Boolean(current.soon && !current.url);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9FD3F7" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <path d="M14 17.5h7M17.5 14v7" />
          </svg>
          <span className="brand">TERMINUS</span>
        </div>
        <nav className="tabs">
          <span className="tab active">BIBLIOTHÈQUE</span>
        </nav>
        <div className="user">
          <span className="avatar" aria-hidden="true">M</span>
          <span>mehdib</span>
        </div>
      </header>

      <div className="body">
        <aside className="side">
          <div className="sidehead">MES APPS ({apps.length})</div>
          {apps.map((a) => (
            <button key={a.id} className={"row" + (a.id === selId ? " on" : "")} aria-pressed={a.id === selId} onClick={() => pick(a.id)} onDoubleClick={() => void launch(a)}>
              <span className="tile" style={{ background: a.color, color: a.ink }}>{a.initial}</span>
              <span className="rowtext">
                <span className="rowname">{a.name}</span>
                <span className="rowtag">{a.soon && !a.url ? "En construction" : a.tag}</span>
              </span>
            </button>
          ))}
        </aside>

        <main className="page">
          <div className="hero" style={{ background: current.hero }}>
            <HeroArt art={current.art} />
            <div className="herotext">
              <span className="kicker">{current.kicker}</span>
              <h1>{current.name}</h1>
            </div>
          </div>

          <div className="actions">
            {soon ? (
              <button className="launch" disabled>EN CONSTRUCTION</button>
            ) : (
              <button className="launch" onClick={() => void launch(current)} disabled={busy}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true">
                  <path d="M6 4l14 8-14 8z" />
                </svg>
                {busy ? "OUVERTURE…" : "LANCER"}
              </button>
            )}
            <div className="fact">
              <span className="label">S'OUVRE</span>
              <span>Dans TERMINUS</span>
            </div>
            <div className="fact">
              <span className="label">ADRESSE</span>
              {available ? <span className="mono">{new URL(current.url).host}</span> : <span>À renseigner</span>}
            </div>
            <button className="ghost settingsbtn" onClick={() => setSettings({ id: current.id, launchAfter: false })}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
              </svg>
              Réglages
            </button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}

          <section className="about">
            <h2>À PROPOS</h2>
            <p>{current.about}</p>
            {soon && <p className="note">OPTIMUS n'est pas encore en ligne. Dès qu'il a une adresse, indique-la dans Réglages : le bouton LANCER apparaîtra.</p>}
          </section>
        </main>
      </div>

      {settings && (
        <SettingsDialog
          app={apps.find((a) => a.id === settings.id)!}
          launchAfter={settings.launchAfter}
          onCancel={() => setSettings(null)}
          onSave={(url) => saveSettings(settings.id, url, settings.launchAfter)}
        />
      )}
    </div>
  );
}

function SettingsDialog(props: { app: AppEntry; launchAfter: boolean; onCancel: () => void; onSave: (url: string) => void }) {
  const { app, launchAfter, onCancel, onSave } = props;
  const [value, setValue] = useState(app.url);
  const [msg, setMsg] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) {
      onSave("");
      return;
    }
    const url = normalizeUrl(value);
    if (!url) {
      setMsg("Adresse non reconnue. Exemple : https://nexus-xxxx.pages.dev");
      return;
    }
    onSave(url);
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title" onSubmit={submit}>
        <h2 id="dlg-title">Réglages de {app.name}</h2>
        {launchAfter && <p className="lead">TERMINUS a besoin de l'adresse de {app.name} pour l'ouvrir.</p>}
        <label htmlFor="url">Adresse de {app.name}</label>
        <input id="url" ref={input} className="mono" value={value} onChange={(e) => { setValue(e.target.value); setMsg(""); }} placeholder="https://….pages.dev" spellCheck={false} autoComplete="off" />
        <p className="help">
          Ouvre {app.name} dans ton navigateur comme d'habitude et copie l'adresse de la barre du haut (elle finit par <span className="mono">.pages.dev</span>).
        </p>
        {msg && <p className="error" role="alert">{msg}</p>}
        <div className="dlgactions">
          <button type="button" className="ghost" onClick={onCancel}>Annuler</button>
          <button type="submit" className="primary">{launchAfter ? "Enregistrer et lancer" : "Enregistrer"}</button>
        </div>
      </form>
    </div>
  );
}

function HeroArt({ art }: { art: AppEntry["art"] }) {
  if (art === "frise") {
    return (
      <svg className="art" viewBox="0 0 800 260" preserveAspectRatio="none" aria-hidden="true">
        <g stroke="#FFC21A" strokeOpacity="0.18">
          <path d="M0 200H800" />
          <path d="M100 60V220M250 60V220M400 60V220M550 60V220M700 60V220" />
        </g>
        <rect x="70" y="92" width="150" height="18" rx="3" fill="#FFC21A" />
        <rect x="180" y="124" width="220" height="18" rx="3" fill="#FFC21A" fillOpacity="0.7" />
        <rect x="360" y="156" width="170" height="18" rx="3" fill="#FFC21A" fillOpacity="0.45" />
        <circle cx="470" cy="200" r="7" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg className="art" viewBox="0 0 800 260" preserveAspectRatio="none" aria-hidden="true">
      <g stroke="#FFFFFF" strokeOpacity="0.12">
        <path d="M0 130H800" />
        <path d="M100 30V230M250 30V230M400 30V230M550 30V230M700 30V230" />
      </g>
      <g stroke="#FF4D63" strokeWidth="3" fill="none">
        <path d="M80 130L260 40L330 40L420 130" />
        <path d="M160 130L300 220L380 220L470 130" />
        <path d="M300 130L460 60L520 60L640 130" />
        <path d="M420 130L560 200L640 200L740 130" />
      </g>
    </svg>
  );
}
