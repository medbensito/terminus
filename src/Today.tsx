import { useCallback, useEffect, useRef, useState } from "react";
import {
  dayState,
  fetchPlanning,
  hm,
  loadCode,
  loadSnapshot,
  login,
  NexusError,
  saveCode,
  saveSnapshot,
  sinceText,
  Snapshot,
  untilText,
  vehicleSummary,
  type DayState,
} from "./today";

const REFRESH_MS = 60_000;

type Status = "no-address" | "login" | "loading" | "ok" | "offline" | "error";

export interface TodayData {
  status: Status;
  snapshot: Snapshot | null;
  state: DayState | null;
  now: number;
  refresh: () => void;
  connect: (user: string, password: string) => Promise<void>;
  useCode: (code: string) => Promise<void>;
  disconnect: () => void;
  loginNotice: string;
  codeMode: boolean;
  setCodeMode: (v: boolean) => void;
}

/** Données de l'écran Aujourd'hui, partagées avec la ligne (sous-titre de l'arrêt). */
export function useToday(nexusUrl: string): TodayData {
  const [code, setCode] = useState(loadCode);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(loadSnapshot);
  const [status, setStatus] = useState<Status>(() => (!nexusUrl ? "no-address" : !loadCode() ? "login" : "loading"));
  const [now, setNow] = useState(() => Date.now());
  const [loginNotice, setLoginNotice] = useState("");
  const [codeMode, setCodeMode] = useState(false);
  const inflight = useRef(false);

  const load = useCallback(
    async (withCode: string) => {
      if (!nexusUrl) return setStatus("no-address");
      if (!withCode) return setStatus("login");
      if (inflight.current) return;
      inflight.current = true;
      try {
        const s = await fetchPlanning(nexusUrl, withCode);
        setSnapshot(s);
        saveSnapshot(s);
        setStatus("ok");
      } catch (e) {
        const kind = e instanceof NexusError ? e.kind : "error";
        if (kind === "unauthorized") {
          saveCode("");
          setCode("");
          setLoginNotice("Ta connexion à NEXUS n'est plus valable. Reconnecte-toi.");
          setStatus("login");
        } else {
          setStatus(kind === "offline" ? "offline" : "error");
        }
      } finally {
        inflight.current = false;
        setNow(Date.now());
      }
    },
    [nexusUrl],
  );

  // Au démarrage, quand l'adresse change, puis chaque minute et au retour sur la fenêtre.
  useEffect(() => {
    void load(code);
    const id = window.setInterval(() => void load(code), REFRESH_MS);
    const onFocus = () => void load(code);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [code, load]);

  // Le temps restant avance tout seul.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const accept = (c: string) => {
    saveCode(c);
    setCode(c);
    setLoginNotice("");
    setStatus("loading");
  };

  const connect = async (user: string, password: string) => {
    try {
      accept(await login(nexusUrl, user, password));
    } catch (e) {
      const kind = e instanceof NexusError ? e.kind : "error";
      if (kind === "login-disabled") {
        setCodeMode(true);
        throw new Error("NEXUS ne demande pas d'identifiant : saisis plutôt son code d'accès.");
      }
      throw new Error(
        kind === "bad-credentials"
          ? "Identifiant ou mot de passe incorrect."
          : kind === "too-many"
            ? "Trop d'essais. Réessaie dans 15 minutes."
            : kind === "offline"
              ? "NEXUS ne répond pas. Vérifie la connexion Internet, puis réessaie."
              : "La connexion a échoué. Réessaie dans un instant.",
      );
    }
  };

  const useCode = async (c: string) => {
    try {
      const s = await fetchPlanning(nexusUrl, c.trim());
      setSnapshot(s);
      saveSnapshot(s);
      saveCode(c.trim());
      setCode(c.trim());
      setLoginNotice("");
      setStatus("ok");
    } catch (e) {
      const kind = e instanceof NexusError ? e.kind : "error";
      throw new Error(kind === "unauthorized" ? "Code d'accès incorrect." : "NEXUS ne répond pas. Réessaie dans un instant.");
    }
  };

  const disconnect = () => {
    saveCode("");
    saveSnapshot(null);
    setCode("");
    setSnapshot(null);
    setStatus("login");
  };

  const state = snapshot ? dayState(snapshot.planning, now) : null;
  return {
    status: !nexusUrl ? "no-address" : status,
    snapshot,
    state,
    now,
    refresh: () => void load(code),
    connect,
    useCode,
    disconnect,
    loginNotice,
    codeMode,
    setCodeMode,
  };
}

/** Sous-titre de l'arrêt Aujourd'hui sur la ligne. */
export function todayCaption(t: TodayData): string {
  if (t.status === "no-address" || t.status === "login") return "Prochaine vague de NEXUS";
  if (!t.state) return t.status === "offline" ? "Hors ligne" : "Lecture du planning…";
  if (t.state.kind === "next") return `Prochaine vague ${hm(t.state.wave.dockAt)}`;
  if (t.state.kind === "done") return `Dernière vague ${hm(t.state.wave.dockAt)}`;
  return "Planning pas encore chargé";
}

export function TodayPage(props: { today: TodayData; onOpenNexus: () => void; onSetAddress: () => void; busy: boolean }) {
  const { today: t, onOpenNexus, onSetAddress, busy } = props;
  const date = new Date(t.now).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <section className="board board-today" aria-labelledby="station-title">
        <TodayArt />
        <div className="board-text">
          <h1 id="station-title">Aujourd'hui</h1>
          <p className="board-role">{date[0].toUpperCase() + date.slice(1)}</p>
        </div>
      </section>

      {t.status === "no-address" && (
        <section className="today-panel">
          <h2>Adresse de NEXUS manquante</h2>
          <p>Pour afficher la prochaine vague, TERMINUS lit le planning du jour dans NEXUS. Indique d'abord l'adresse de NEXUS.</p>
          <button className="go small" onClick={onSetAddress}>
            Renseigner l'adresse
          </button>
        </section>
      )}

      {t.status === "login" && <LoginPanel today={t} />}

      {t.status !== "no-address" && t.status !== "login" && (
        <>
          {t.status === "offline" && (
            <p className="offline" role="status">
              <strong>Hors ligne.</strong>{" "}
              {t.snapshot ? `Dernière info reçue à ${hm(t.snapshot.receivedAt)} (${sinceText(t.snapshot.receivedAt, t.now)}).` : "TERMINUS n'a pas pu joindre NEXUS."}{" "}
              <button className="linklike" onClick={t.refresh}>
                Réessayer
              </button>
            </p>
          )}
          {t.status === "error" && (
            <p className="offline" role="status">
              <strong>NEXUS a répondu par une erreur.</strong> {t.snapshot ? `Dernière info reçue à ${hm(t.snapshot.receivedAt)}.` : ""}{" "}
              <button className="linklike" onClick={t.refresh}>
                Réessayer
              </button>
            </p>
          )}

          {!t.state && t.status === "loading" && <p className="today-loading">Lecture du planning du jour…</p>}

          {t.state?.kind === "none" && (
            <section className="today-panel">
              <h2>Planning du jour pas encore chargé</h2>
              <p>La prochaine vague apparaîtra ici dès que le planning du jour sera validé dans NEXUS.</p>
              <button className="go small" onClick={onOpenNexus} disabled={busy}>
                Ouvrir NEXUS
              </button>
            </section>
          )}

          {(t.state?.kind === "next" || t.state?.kind === "done") && (
            <WaveBoard state={t.state} now={t.now} onOpenNexus={onOpenNexus} busy={busy} />
          )}

          {t.snapshot && t.state && (
            <p className="today-source num">
              {t.state.kind !== "none" && t.snapshot.savedAt ? `Planning validé dans NEXUS à ${hm(t.snapshot.savedAt)} · ` : ""}Lu à {hm(t.snapshot.receivedAt)} ·{" "}
              <button className="linklike" onClick={t.refresh}>
                Actualiser
              </button>{" "}
              ·{" "}
              <button className="linklike" onClick={t.disconnect}>
                Se déconnecter de NEXUS
              </button>
            </p>
          )}
        </>
      )}
    </>
  );
}

function WaveBoard({ state, now, onOpenNexus, busy }: { state: Extract<DayState, { kind: "next" | "done" }>; now: number; onOpenNexus: () => void; busy: boolean }) {
  const w = state.wave;
  const next = state.kind === "next";
  return (
    <section className="wave" aria-labelledby="wave-title">
      <h2 id="wave-title">{next ? "Prochaine vague" : "Dernière vague partie"}</h2>
      <div className="wave-board">
        <div className="wave-time">
          <span className="wave-label">Mise à quai</span>
          <span className="wave-clock num">{hm(w.dockAt)}</span>
          <span className={"wave-until num" + (next && w.dockAt - now <= 15 * 60_000 ? " soon" : "")}>
            {next ? untilText(w.dockAt, now) : `partie ${sinceText(w.dockAt, now)}`}
          </span>
        </div>
        <div className="wave-fleet">
          <p className="wave-summary">{vehicleSummary(w)}</p>
          {w.vehicles.length > 0 && (
            <ul className="platform">
              {w.vehicles.map((v) => (
                <li key={v.kind + v.number}>
                  <span className={"kind k-" + (v.kind === "Remorque" ? "r" : "p")}>{v.kind}</span>
                  <span className="vnum num">{v.number}</span>
                </li>
              ))}
            </ul>
          )}
          {!next && <p className="wave-note">Plus aucune vague prévue aujourd'hui dans le planning.</p>}
        </div>
      </div>
      <div className="wave-actions">
        <button className="go" onClick={onOpenNexus} disabled={busy}>
          <span className="go-label">Ouvrir NEXUS</span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </section>
  );
}

function LoginPanel({ today: t }: { today: TodayData }) {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCodeValue] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setPending(true);
    try {
      if (t.codeMode) await t.useCode(code);
      else await t.connect(user.trim(), password);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "La connexion a échoué.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form className="today-panel login" onSubmit={submit} aria-labelledby="login-title">
      <h2 id="login-title">Connexion à NEXUS</h2>
      <p>
        {t.loginNotice ||
          "Pour lire la prochaine vague, TERMINUS se connecte une fois à NEXUS avec tes identifiants. Ils ne sont pas gardés : seule la connexion l'est."}
      </p>
      {t.codeMode ? (
        <div className="field">
          <label htmlFor="nx-code">Code d'accès de NEXUS</label>
          <input id="nx-code" type="password" value={code} onChange={(e) => setCodeValue(e.target.value)} autoComplete="off" required />
        </div>
      ) : (
        <div className="fields">
          <div className="field">
            <label htmlFor="nx-user">Identifiant</label>
            <input id="nx-user" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" spellCheck={false} required />
          </div>
          <div className="field">
            <label htmlFor="nx-pass">Mot de passe</label>
            <input id="nx-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
        </div>
      )}
      {msg && (
        <p className="field-error" role="alert">
          {msg}
        </p>
      )}
      <div className="login-actions">
        <button type="submit" className="go small" disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </button>
        <button type="button" className="linklike" onClick={() => t.setCodeMode(!t.codeMode)}>
          {t.codeMode ? "Utiliser l'identifiant et le mot de passe" : "Utiliser le code d'accès"}
        </button>
      </div>
    </form>
  );
}

/** Motif du panneau Aujourd'hui : la ligne qui part du terminus vers les stations. */
function TodayArt() {
  return (
    <svg className="board-art" viewBox="0 0 560 232" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
      <g stroke="#FFFFFF" strokeOpacity="0.14">
        <path d="M210 40V196M300 40V196M390 40V196M480 40V196" />
      </g>
      <path d="M236 116H530" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="6" strokeLinecap="round" />
      <rect x="222" y="98" width="10" height="36" rx="3" fill="#FFFFFF" />
      <circle cx="356" cy="116" r="12" fill="#FFC21A" stroke="#FFFFFF" strokeWidth="5" />
      <circle cx="456" cy="116" r="12" fill="#C8102E" stroke="#FFFFFF" strokeWidth="5" />
    </svg>
  );
}
