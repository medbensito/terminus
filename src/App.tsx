import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AppEntry,
  formatDepart,
  loadApps,
  loadDeparts,
  normalizeUrl,
  saveDepart,
  saveLast,
  saveUrl,
} from "./apps";
import { closeApp, openApp, reloadApp } from "./tauri";
import { UpdateNotice } from "./Update";
import { TodayPage, todayCaption, useToday } from "./Today";

const TODAY = "today";

type Settings = { id: string; launchAfter: boolean } | null;

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function App() {
  const [apps, setApps] = useState<AppEntry[]>(() => loadApps());
  // TERMINUS s'ouvre toujours sur Aujourd'hui.
  const [selId, setSelId] = useState<string>(TODAY);
  const [running, setRunning] = useState<AppEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [settings, setSettings] = useState<Settings>(null);
  const [departs, setDeparts] = useState<Record<string, number>>(() => loadDeparts());

  const lineRef = useRef<HTMLDivElement>(null);
  const trainRef = useRef<HTMLSpanElement>(null);
  const stationRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  const onToday = selId === TODAY;
  const current = apps.find((a) => a.id === selId) ?? apps[0];
  const nexus = apps.find((a) => a.id === "nexus")!;
  const today = useToday(nexus.url);

  const pick = (id: string) => {
    setSelId(id);
    if (id !== TODAY) saveLast(id);
    setError("");
  };

  /** La rame part du terminus et descend jusqu'à la station de l'app. */
  const runTrain = useCallback(async (id: string) => {
    const train = trainRef.current;
    const line = lineRef.current;
    const stop = stationRefs.current[id];
    if (!train || !line || !stop || reducedMotion()) return;
    const top = (el: HTMLElement) => el.getBoundingClientRect().top - line.getBoundingClientRect().top;
    const origin = top(line.querySelector<HTMLElement>(".origin-dot")!);
    const target = top(stop);
    const anim = train.animate(
      [
        { transform: `translateY(${origin}px) scaleY(1)`, opacity: 0 },
        { transform: `translateY(${origin}px) scaleY(1)`, opacity: 1, offset: 0.08 },
        { transform: `translateY(${target}px) scaleY(1)`, opacity: 1, offset: 0.86 },
        { transform: `translateY(${target}px) scaleY(0.6)`, opacity: 0 },
      ],
      { duration: 640, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
    await anim.finished.catch(() => undefined);
  }, []);

  const launch = useCallback(
    async (app: AppEntry) => {
      if (!app.url) {
        setSettings({ id: app.id, launchAfter: true });
        return;
      }
      if (busy) return;
      setBusy(true);
      setError("");
      try {
        await runTrain(app.id);
        await openApp(app.url);
        setDeparts(saveDepart(app.id, Date.now()));
        setRunning(app);
      } catch (e) {
        setError(typeof e === "string" ? e : "Impossible d'ouvrir l'app.");
      } finally {
        setBusy(false);
      }
    },
    [runTrain, busy],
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

  // App lancée : la bibliothèque n'est plus que la barre du haut (44 px).
  if (running) {
    return (
      <div className="runbar">
        <button className="runback" onClick={back}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Bibliothèque
        </button>
        <span className="runline" aria-hidden="true">
          <span className="runline-track" />
          <span className="bullet small" style={{ background: running.color }} />
        </span>
        <span className="runname">{running.name}</span>
        <span className="runrole">{running.role}</span>
        <button className="runicon" onClick={() => void reloadApp()} aria-label={`Recharger ${running.name}`} title="Recharger">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
          </svg>
        </button>
        <span className="runbrand">TERMINUS</span>
      </div>
    );
  }

  const soon = Boolean(current.soon && !current.url);
  const host = current.url ? new URL(current.url).host : "";

  return (
    <div className="shell">
      <header className="band">
        <div className="brand">
          <TIcon size={28} />
          <span className="wordmark">TERMINUS</span>
        </div>
        <div className="band-right">
          <Clock />
          <span className="band-sep" aria-hidden="true" />
          <span className="user">mehdib</span>
        </div>
      </header>

      <UpdateNotice />

      <div className="body">
        <nav className="lines" aria-label="Mes apps">
          <h2 className="lines-title">
            Mes apps <span className="count">{apps.length}</span>
          </h2>
          <div className="line" ref={lineRef}>
            <span className="train" ref={trainRef} aria-hidden="true" />
            <button
              className={"station origin-station" + (onToday ? " on" : "")}
              aria-current={onToday ? "page" : undefined}
              onClick={() => pick(TODAY)}
            >
              <span className="origin-dot" aria-hidden="true" />
              <span className="station-text">
                <span className="station-top">
                  <span className="station-name">Aujourd'hui</span>
                  {onToday && <span className="here">Vous êtes ici</span>}
                </span>
                <span className="station-role num">{todayCaption(today)}</span>
              </span>
            </button>
            {apps.map((a, i) => {
              const on = !onToday && a.id === selId;
              return (
                <button
                  key={a.id}
                  className={"station" + (on ? " on" : "") + (i === apps.length - 1 ? " last" : "")}
                  aria-current={on ? "page" : undefined}
                  onClick={() => pick(a.id)}
                  onDoubleClick={() => void launch(a)}
                >
                  <span
                    className="bullet"
                    ref={(el) => {
                      stationRefs.current[a.id] = el;
                    }}
                    style={{ background: a.color }}
                    aria-hidden="true"
                  />
                  <span className="station-text">
                    <span className="station-top">
                      <span className="station-name">{a.name}</span>
                      {on && <span className="here">Vous êtes ici</span>}
                    </span>
                    <span className="station-role">{a.soon && !a.url ? "En construction" : a.role}</span>
                  </span>
                </button>
              );
            })}
            <span className="tail" aria-hidden="true" />
          </div>
        </nav>

        <main className="page">
          {onToday ? (
            <TodayPage
              today={today}
              busy={busy}
              onOpenNexus={() => {
                if (!nexus.url) setSettings({ id: nexus.id, launchAfter: true });
                else void launch(nexus);
              }}
              onSetAddress={() => setSettings({ id: nexus.id, launchAfter: false })}
            />
          ) : (
          <>
          <section
            className="board"
            style={{ background: current.color, color: current.ink }}
            aria-labelledby="station-title"
            key={current.id}
          >
            <BoardArt art={current.art} ink={current.ink} />
            <div className="board-text">
              <h1 id="station-title">{current.name}</h1>
              <p className="board-role">{current.role}</p>
            </div>
          </section>

          <section className="depart" aria-label={`Départ vers ${current.name}`}>
            {soon ? (
              <button className="go" disabled>
                En construction
              </button>
            ) : (
              <button className={"go" + (busy ? " busy" : "")} onClick={() => void launch(current)} aria-busy={busy || undefined} aria-disabled={busy || undefined}>
                <span className="go-label">{busy ? "Départ…" : "Lancer"}</span>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            )}
            <dl className="timetable">
              <div>
                <dt>S'ouvre</dt>
                <dd>Dans TERMINUS</dd>
              </div>
              <div>
                <dt>Adresse</dt>
                <dd>{host ? <span className="num">{host}</span> : <span className="missing">À renseigner</span>}</dd>
              </div>
              <div>
                <dt>Dernier départ</dt>
                <dd className="num">{formatDepart(departs[current.id])}</dd>
              </div>
            </dl>
            <button className="quiet" onClick={() => setSettings({ id: current.id, launchAfter: false })}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
                <circle cx="16" cy="7" r="2" />
                <circle cx="10" cy="17" r="2" />
              </svg>
              Réglages
            </button>
          </section>
          {error && (
            <p className="alert" role="alert">
              <strong>Départ impossible.</strong> {error} Vérifie l'adresse dans Réglages, puis réessaie.
            </p>
          )}

          <section className="departures" aria-labelledby="dep-title">
            <h2 id="dep-title">Tableau des départs</h2>
            <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Ligne</th>
                  <th scope="col">Destination</th>
                  <th scope="col">Dernier départ</th>
                  <th scope="col">État</th>
                  <th scope="col"><span className="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => {
                  const ready = Boolean(a.url);
                  return (
                    <tr key={a.id} className={a.id === selId ? "on" : undefined} onClick={() => pick(a.id)}>
                      <td>
                        <span className="cell-line">
                          <span className="bullet tiny" style={{ background: a.color }} aria-hidden="true" />
                          {a.name}
                        </span>
                      </td>
                      <td>{a.role}</td>
                      <td className="num">{formatDepart(departs[a.id])}</td>
                      <td>
                        <span className={"state " + (ready ? "ready" : "todo")}>{ready ? "Prête" : "Adresse à renseigner"}</span>
                      </td>
                      <td className="cell-action">
                        <button
                          className="quiet small"
                          onClick={(e) => {
                            e.stopPropagation();
                            pick(a.id);
                            void launch(a);
                          }}
                          disabled={busy}
                          aria-label={`Lancer ${a.name}`}
                        >
                          Lancer
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </section>

          <section className="about">
            <h2>À propos de {current.name}</h2>
            <p>{current.about}</p>
            {soon && (
              <p className="note">
                {current.name} n'est pas encore en ligne. Dès qu'il a une adresse, indique-la dans Réglages : le bouton Lancer apparaîtra.
              </p>
            )}
          </section>
          </>
          )}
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

/** Horloge de quai : heure locale, mise à jour chaque minute. */
function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  const hm = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const day = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return (
    <span className="clock">
      <span className="clock-day">{day}</span>
      <time className="clock-time num" dateTime={now.toISOString()}>
        {hm}
      </time>
    </span>
  );
}

function TIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#0B1424" />
      <rect x="12" y="12" width="40" height="9" rx="3" fill="#9FD3F7" />
      <rect x="28" y="21" width="8" height="32" rx="2" fill="#9FD3F7" />
      <circle cx="32" cy="32" r="5" fill="#FFC21A" stroke="#0B1424" strokeWidth="2" />
      <circle cx="32" cy="45" r="5" fill="#C8102E" stroke="#0B1424" strokeWidth="2" />
    </svg>
  );
}

function SettingsDialog(props: { app: AppEntry; launchAfter: boolean; onCancel: () => void; onSave: (url: string) => void }) {
  const { app, launchAfter, onCancel, onSave } = props;
  const [value, setValue] = useState(app.url);
  const [msg, setMsg] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);

  useEffect(() => {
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
        <div className="dialog-head" style={{ background: app.color, color: app.ink }}>
          <span className="bullet on-band" style={{ background: app.color }} aria-hidden="true" />
          <h2 id="dlg-title">Réglages de {app.name}</h2>
        </div>
        <div className="dialog-body">
          {launchAfter && <p className="lead">TERMINUS a besoin de l'adresse de {app.name} pour l'ouvrir.</p>}
          <label htmlFor="url">Adresse de {app.name}</label>
          <input
            id="url"
            ref={input}
            className="num"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setMsg("");
            }}
            placeholder="https://….pages.dev"
            spellCheck={false}
            autoComplete="off"
            aria-invalid={msg ? true : undefined}
            aria-describedby="url-help"
          />
          <p className="help" id="url-help">
            Ouvre {app.name} dans ton navigateur comme d'habitude et copie l'adresse de la barre du haut (elle finit par <span className="num">.pages.dev</span>).
          </p>
          {msg && (
            <p className="field-error" role="alert">
              {msg}
            </p>
          )}
          <div className="dialog-actions">
            <button type="button" className="quiet" onClick={onCancel}>
              Annuler
            </button>
            <button type="submit" className="go small">
              {launchAfter ? "Enregistrer et lancer" : "Enregistrer"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/** Motif du panneau de station : frise pour NEXUS, graphique horaire pour OPTIMUS. */
function BoardArt({ art, ink }: { art: AppEntry["art"]; ink: string }) {
  if (art === "frise") {
    return (
      <svg className="board-art" viewBox="0 0 560 232" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
        <g stroke={ink} strokeOpacity="0.18">
          <path d="M150 184H560" />
          <path d="M210 40V196M300 40V196M390 40V196M480 40V196" />
        </g>
        <g fontFamily="'Barlow', sans-serif" fontSize="12" fontWeight="600" fill={ink} fillOpacity="0.62">
          <text x="198" y="30">08:30</text>
          <text x="288" y="30">11:30</text>
          <text x="378" y="30">14:30</text>
          <text x="468" y="30">17:30</text>
        </g>
        <rect x="226" y="60" width="124" height="18" rx="9" fill={ink} />
        <rect x="300" y="92" width="164" height="18" rx="9" fill={ink} fillOpacity="0.62" />
        <rect x="392" y="124" width="144" height="18" rx="9" fill={ink} fillOpacity="0.32" />
        <path d="M366 48V184" stroke={ink} strokeWidth="2.5" />
        <circle cx="366" cy="184" r="7" fill={ink} />
      </svg>
    );
  }
  return (
    <svg className="board-art" viewBox="0 0 560 232" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
      <g stroke={ink} strokeOpacity="0.2">
        <path d="M190 116H560" />
        <path d="M240 26V206M330 26V206M420 26V206M510 26V206" />
      </g>
      <g stroke={ink} strokeWidth="3.5" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M204 116L298 44L340 44L402 116" />
        <path d="M258 116L340 188L382 188L444 116" strokeOpacity="0.7" />
        <path d="M342 116L432 60L466 60L534 116" strokeOpacity="0.45" />
      </g>
      <g fill={ink}>
        <circle cx="298" cy="44" r="5" />
        <circle cx="340" cy="188" r="5" />
        <circle cx="432" cy="60" r="5" />
      </g>
    </svg>
  );
}
