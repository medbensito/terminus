import { useEffect, useRef, useState } from "react";
import { check, Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { inTerminus } from "./tauri";

// Mise à jour automatique : TERMINUS regarde sur GitHub (Releases) s'il existe
// une version plus récente, au démarrage puis toutes les 6 heures. Le fichier
// téléchargé est signé : TERMINUS refuse une mise à jour non signée.

type Phase =
  | { kind: "idle" }
  | { kind: "available"; update: Update }
  | { kind: "downloading"; version: string; pct: number | null }
  | { kind: "error"; update: Update; message: string };

const EVERY = 6 * 60 * 60 * 1000;

export function UpdateBanner() {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [hidden, setHidden] = useState<string | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (!inTerminus) return;
    let stop = false;
    const look = async () => {
      if (busy.current) return;
      try {
        const update = await check();
        if (!stop && update) setPhase((p) => (p.kind === "idle" ? { kind: "available", update } : p));
      } catch {
        /* hors ligne ou GitHub injoignable : on réessaiera plus tard */
      }
    };
    void look();
    const id = window.setInterval(look, EVERY);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, []);

  const install = async (update: Update) => {
    busy.current = true;
    let total = 0;
    let done = 0;
    setPhase({ kind: "downloading", version: update.version, pct: null });
    try {
      await update.downloadAndInstall((ev) => {
        if (ev.event === "Started") total = ev.data.contentLength ?? 0;
        if (ev.event === "Progress") {
          done += ev.data.chunkLength;
          setPhase({ kind: "downloading", version: update.version, pct: total ? Math.min(100, Math.round((done / total) * 100)) : null });
        }
      });
      // Sous Windows, l'installeur ferme TERMINUS et le relance tout seul ;
      // ailleurs, on relance nous-mêmes.
      await relaunch();
    } catch (e) {
      busy.current = false;
      const raw = typeof e === "string" ? e : String(e);
      const message = /signature/i.test(raw)
        ? "fichier non signé ou modifié, installation refusée"
        : "la nouvelle version n'a pas pu être téléchargée";
      setPhase({ kind: "error", update, message });
    }
  };

  if (phase.kind === "idle") return null;
  if (phase.kind === "available" && hidden === phase.update.version) return null;

  return (
    <div className="update" role="status">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
      </svg>
      {phase.kind === "available" && (
        <>
          <span>
            Nouvelle version de TERMINUS : <strong>{phase.update.version}</strong>
          </span>
          <button className="primary small" onClick={() => void install(phase.update)}>Installer maintenant</button>
          <button className="ghost small" onClick={() => setHidden(phase.update.version)}>Plus tard</button>
        </>
      )}
      {phase.kind === "downloading" && (
        <span>
          Téléchargement de la version {phase.version}… {phase.pct !== null ? `${phase.pct} %` : ""} TERMINUS va redémarrer.
        </span>
      )}
      {phase.kind === "error" && (
        <>
          <span>La mise à jour a échoué ({phase.message}).</span>
          <button className="primary small" onClick={() => void install(phase.update)}>Réessayer</button>
        </>
      )}
    </div>
  );
}
