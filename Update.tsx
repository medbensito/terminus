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

export function UpdateNotice() {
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
    <div className="notice" role="status">
      <span className="notice-tag">Info</span>
      {phase.kind === "available" && (
        <>
          <span className="notice-text">
            Nouvelle version de TERMINUS : <strong className="num">{phase.update.version}</strong>
          </span>
          <button className="go small" onClick={() => void install(phase.update)}>Installer maintenant</button>
          <button className="quiet small" onClick={() => setHidden(phase.update.version)}>Plus tard</button>
        </>
      )}
      {phase.kind === "downloading" && (
        <span className="notice-text">
          Téléchargement de la version <span className="num">{phase.version}</span>
          {phase.pct !== null ? <span className="num"> : {phase.pct} %</span> : null}. TERMINUS va redémarrer.
          <span className="notice-bar" aria-hidden="true">
            <span style={{ width: `${phase.pct ?? 8}%` }} />
          </span>
        </span>
      )}
      {phase.kind === "error" && (
        <>
          <span className="notice-text">La mise à jour a échoué : {phase.message}.</span>
          <button className="go small" onClick={() => void install(phase.update)}>Réessayer</button>
        </>
      )}
    </div>
  );
}
