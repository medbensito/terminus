// Écran « Aujourd'hui » : lecture du planning du jour gardé par le serveur de NEXUS
// (GET /api/planning, code d'accès obligatoire) et calcul de la prochaine vague.
// Même regroupement que NEXUS : une vague = toutes les lignes qui ont la même heure de mise à quai.

import { invoke } from "@tauri-apps/api/core";
import { inTerminus } from "./tauri";

export interface Delivery {
  tourNumber: number | null;
  dockTime: string | null;
  trailer: string | null;
  vehicle: string | null;
  registration: string | null;
}

export interface Planning {
  tourDate: string | null;
  deliveries: Delivery[];
}

export type VehicleKind = "Remorque" | "Porteur" | "PT & 14T";

export interface WaveVehicle {
  kind: VehicleKind;
  number: string;
}

export interface Wave {
  /** « AAAA-MM-JJTHH:MM », heure locale de mise à quai. */
  dockTime: string;
  dockAt: number;
  /** Véhicules de la vague, un par tournée (tournées sans véhicule écrit : comptées à part). */
  vehicles: WaveVehicle[];
  unnamed: number;
}

export type DayState =
  | { kind: "next"; wave: Wave }
  | { kind: "done"; wave: Wave }
  | { kind: "none" };

/** Les données reçues de NEXUS et l'heure où elles l'ont été (pour le hors ligne). */
export interface Snapshot {
  savedAt: number | null;
  planning: Planning | null;
  receivedAt: number;
}

// --- Calcul ---------------------------------------------------------------------------------------

function localEpoch(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

/** Véhicule d'une tournée, comme dans NEXUS : remorque, sinon immatriculation du porteur, sinon PT & 14T. */
function vehicleOf(lines: Delivery[]): WaveVehicle | null {
  const first = (pick: (d: Delivery) => string | null) => lines.map(pick).find((v) => v) ?? null;
  const trailer = first((d) => d.trailer);
  if (trailer) return { kind: "Remorque", number: trailer };
  const registration = first((d) => d.registration);
  if (registration) return { kind: "Porteur", number: registration };
  const vehicle = first((d) => d.vehicle);
  if (vehicle) return { kind: "PT & 14T", number: vehicle };
  return null;
}

export function wavesOf(planning: Planning): Wave[] {
  const byTour = new Map<number | null, Delivery[]>();
  for (const d of planning.deliveries) {
    const list = byTour.get(d.tourNumber) ?? [];
    list.push(d);
    byTour.set(d.tourNumber, list);
  }
  const slots = new Map<string, Set<number | null>>();
  for (const d of planning.deliveries) {
    if (!d.dockTime) continue;
    const set = slots.get(d.dockTime) ?? new Set();
    set.add(d.tourNumber);
    slots.set(d.dockTime, set);
  }
  const waves: Wave[] = [];
  for (const [dockTime, tours] of slots) {
    const dockAt = localEpoch(dockTime);
    if (dockAt === null) continue;
    const vehicles: WaveVehicle[] = [];
    let unnamed = 0;
    for (const tour of tours) {
      // Équipe lue sur tout le bloc de la tournée, comme dans NEXUS ; une tournée sans numéro : ses lignes de ce créneau.
      const lines = tour === null ? planning.deliveries.filter((d) => d.tourNumber === null && d.dockTime === dockTime) : byTour.get(tour) ?? [];
      const v = vehicleOf(lines);
      if (v && !vehicles.some((x) => x.kind === v.kind && x.number === v.number)) vehicles.push(v);
      else if (!v) unnamed += 1;
    }
    const order: Record<VehicleKind, number> = { Remorque: 0, Porteur: 1, "PT & 14T": 2 };
    vehicles.sort((a, b) => order[a.kind] - order[b.kind] || a.number.localeCompare(b.number, "fr", { numeric: true }));
    waves.push({ dockTime, dockAt, vehicles, unnamed });
  }
  return waves.sort((a, b) => a.dockAt - b.dockAt);
}

const sameDay = (a: number, b: number) => {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
};

/**
 * Prochaine vague (la première dont l'heure n'est pas passée), sinon dernière vague partie aujourd'hui,
 * sinon rien : le planning du jour n'est pas encore chargé (le serveur garde aussi celui de la veille).
 */
export function dayState(planning: Planning | null, now: number): DayState {
  if (!planning) return { kind: "none" };
  const waves = wavesOf(planning);
  const next = waves.find((w) => w.dockAt > now);
  // Une vague à venir dans les 24 h : prochaine vague. Au-delà, c'est un autre jour.
  if (next && next.dockAt - now < 24 * 3600_000) return { kind: "next", wave: next };
  const past = waves.filter((w) => w.dockAt <= now && sameDay(w.dockAt, now));
  if (past.length) return { kind: "done", wave: past[past.length - 1] };
  return { kind: "none" };
}

// --- Textes ---------------------------------------------------------------------------------------

export const hm = (at: number) => new Date(at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** « dans 42 min », « dans 1 h 05 », « maintenant ». */
export function untilText(at: number, now: number): string {
  const min = Math.ceil((at - now) / 60_000);
  if (min <= 0) return "maintenant";
  if (min < 60) return `dans ${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `dans ${h} h ${String(m).padStart(2, "0")}` : `dans ${h} h`;
}

/** « il y a 12 min », « il y a 2 h 10 ». */
export function sinceText(at: number, now: number): string {
  const min = Math.max(0, Math.floor((now - at) / 60_000));
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `il y a ${h} h ${String(m).padStart(2, "0")}` : `il y a ${h} h`;
}

export function vehicleSummary(w: Wave): string {
  const n = w.vehicles.length + w.unnamed;
  const count = (k: VehicleKind) => w.vehicles.filter((v) => v.kind === k).length;
  const parts: string[] = [];
  const r = count("Remorque");
  const p = count("Porteur") + count("PT & 14T");
  if (r) parts.push(`${r} remorque${r > 1 ? "s" : ""}`);
  if (p) parts.push(`${p} porteur${p > 1 ? "s" : ""}`);
  if (w.unnamed) parts.push(`${w.unnamed} sans véhicule écrit`);
  return `${n} véhicule${n > 1 ? "s" : ""}${parts.length ? ` · ${parts.join(", ")}` : ""}`;
}

// --- Appels à NEXUS -------------------------------------------------------------------------------

interface Reply {
  status: number;
  body: string;
}

async function call(base: string, method: "GET" | "POST", path: string, code?: string, body?: unknown): Promise<Reply> {
  const payload = body === undefined ? undefined : JSON.stringify(body);
  if (inTerminus) {
    try {
      return await invoke<Reply>("nexus_call", { base, method, path, code: code ?? null, body: payload ?? null });
    } catch (e) {
      throw new NexusError(e === "offline" ? "offline" : "error");
    }
  }
  // Hors de TERMINUS (développement) : appel direct.
  try {
    const res = await fetch(new URL(path, base), {
      method,
      headers: { ...(code ? { "X-Nexus-Access-Code": code } : {}), ...(payload ? { "Content-Type": "application/json" } : {}) },
      body: payload,
    });
    return { status: res.status, body: await res.text() };
  } catch {
    throw new NexusError("offline");
  }
}

export type NexusErrorKind = "offline" | "unauthorized" | "bad-credentials" | "too-many" | "login-disabled" | "error";

export class NexusError extends Error {
  constructor(public kind: NexusErrorKind) {
    super(kind);
  }
}

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** Connexion avec l'identifiant et le mot de passe de NEXUS : renvoie le code d'accès. */
export async function login(base: string, user: string, password: string): Promise<string> {
  const r = await call(base, "POST", "/api/login", undefined, { login: user, password });
  const data = parse(r.body) as { accessCode?: unknown } | null;
  if (r.status === 200 && typeof data?.accessCode === "string" && data.accessCode) return data.accessCode;
  if (r.status === 401) throw new NexusError("bad-credentials");
  if (r.status === 429) throw new NexusError("too-many");
  if (r.status === 404) throw new NexusError("login-disabled");
  throw new NexusError("error");
}

function cleanPlanning(value: unknown): Planning | null {
  const p = value as { tourDate?: unknown; deliveries?: unknown } | null;
  if (!p || !Array.isArray(p.deliveries)) return null;
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 60) : null);
  return {
    tourDate: typeof p.tourDate === "string" ? p.tourDate : null,
    deliveries: p.deliveries.slice(0, 300).map((d: Record<string, unknown>) => ({
      tourNumber: typeof d?.tourNumber === "number" ? d.tourNumber : null,
      dockTime: typeof d?.dockTime === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(d.dockTime) ? d.dockTime : null,
      trailer: str(d?.trailer),
      vehicle: str(d?.vehicle),
      registration: str(d?.registration),
    })),
  };
}

/** Planning du jour gardé par le serveur de NEXUS. */
export async function fetchPlanning(base: string, code: string): Promise<Snapshot> {
  const r = await call(base, "GET", "/api/planning", code);
  if (r.status === 401) throw new NexusError("unauthorized");
  if (r.status !== 200) throw new NexusError("error");
  const data = parse(r.body) as { savedAt?: unknown; planning?: unknown } | null;
  return {
    savedAt: typeof data?.savedAt === "number" ? data.savedAt : null,
    planning: cleanPlanning(data?.planning),
    receivedAt: Date.now(),
  };
}

// --- Stockage local -------------------------------------------------------------------------------

const KEY_CODE = "terminus.nexusCode";
const KEY_SNAPSHOT = "terminus.today";

export function loadCode(): string {
  try {
    return localStorage.getItem(KEY_CODE) ?? "";
  } catch {
    return "";
  }
}

export function saveCode(code: string): void {
  try {
    if (code) localStorage.setItem(KEY_CODE, code);
    else localStorage.removeItem(KEY_CODE);
  } catch {
    /* sans importance */
  }
}

export function loadSnapshot(): Snapshot | null {
  try {
    const raw = localStorage.getItem(KEY_SNAPSHOT);
    const s = raw ? (JSON.parse(raw) as Snapshot) : null;
    return s && typeof s.receivedAt === "number" ? { ...s, planning: cleanPlanning(s.planning) } : null;
  } catch {
    return null;
  }
}

export function saveSnapshot(s: Snapshot | null): void {
  try {
    if (s) localStorage.setItem(KEY_SNAPSHOT, JSON.stringify(s));
    else localStorage.removeItem(KEY_SNAPSHOT);
  } catch {
    /* sans importance */
  }
}
