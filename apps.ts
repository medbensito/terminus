// Liste des apps de TERMINUS, enregistrée sur le PC (stockage local de la
// bibliothèque). Ajouter une app plus tard = une entrée de plus ici.

export type HeroArt = "frise" | "graphique";

export interface AppEntry {
  id: string;
  name: string;
  initial: string;
  tag: string;
  /** Ce que fait l'app, en une ligne, sous son nom. */
  role: string;
  about: string;
  /** Couleur de ligne de l'app, et couleur du texte posé dessus. */
  color: string;
  ink: string;
  art: HeroArt;
  /** Adresse de l'app ; vide tant qu'elle n'est pas renseignée. */
  url: string;
  /** App pas encore en ligne : « En construction » tant qu'elle n'a pas d'adresse. */
  soon?: boolean;
}

const DEFAULTS: AppEntry[] = [
  {
    id: "nexus",
    name: "NEXUS",
    initial: "N",
    tag: "Planning · CarrierWeb",
    role: "Assistant de livraison",
    about:
      "Lit le planning Excel du jour, suit les véhicules dans CarrierWeb et prévient avant chaque vague de mise à quai. Reportings Ponctualité et Mise à quai.",
    color: "#FFC21A",
    ink: "#14213A",
    art: "frise",
    url: "",
  },
  {
    id: "optimus",
    name: "OPTIMUS",
    initial: "O",
    tag: "Optimisation de tournées",
    role: "Optimisation de tournées",
    about:
      "Lit les prévisions du jour et propose le planning de livraison complet (tournées, véhicules, mises à quai), à retoucher puis exporter au format officiel.",
    color: "#C8102E",
    ink: "#FFFFFF",
    art: "graphique",
    url: "",
  },
];

const KEY_URLS = "terminus.urls";
const KEY_DEPARTS = "terminus.departs";
const KEY_LAST = "terminus.last";

function readUrls(): Record<string, string> {
  try {
    const raw = localStorage.getItem(KEY_URLS);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

/** Les apps, avec les adresses enregistrées sur ce PC. */
export function loadApps(): AppEntry[] {
  const urls = readUrls();
  return DEFAULTS.map((a) => ({ ...a, url: typeof urls[a.id] === "string" ? urls[a.id] : "" }));
}

export function saveUrl(id: string, url: string): void {
  const urls = readUrls();
  urls[id] = url;
  try {
    localStorage.setItem(KEY_URLS, JSON.stringify(urls));
  } catch {
    /* stockage indisponible : l'adresse vaut pour cette ouverture seulement */
  }
}

export function loadLast(): string {
  try {
    return localStorage.getItem(KEY_LAST) ?? "nexus";
  } catch {
    return "nexus";
  }
}

export function saveLast(id: string): void {
  try {
    localStorage.setItem(KEY_LAST, id);
  } catch {
    /* sans importance */
  }
}

/**
 * Vérifie et normalise une adresse saisie : « nexus-abc.pages.dev » devient
 * « https://nexus-abc.pages.dev/ ». Renvoie null si elle n'est pas valable.
 */
export function normalizeUrl(input: string): string | null {
  let s = input.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) {
    const local = /^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(s);
    s = (local ? "http://" : "https://") + s;
  }
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".") && u.hostname !== "localhost") return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** Heure du dernier lancement de chaque app (horodatage ms). */
export function loadDeparts(): Record<string, number> {
  try {
    const raw = localStorage.getItem(KEY_DEPARTS);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDepart(id: string, at: number): Record<string, number> {
  const all = loadDeparts();
  all[id] = at;
  try {
    localStorage.setItem(KEY_DEPARTS, JSON.stringify(all));
  } catch {
    /* sans importance */
  }
  return all;
}

/** « aujourd'hui 08:42 », « hier 17:05 », « 03/12 09:10 » ou « jamais ». */
export function formatDepart(at: number | undefined, now = new Date()): string {
  if (!at) return "Jamais";
  const d = new Date(at);
  const hm = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return `Aujourd'hui ${hm}`;
  if (diff === 1) return `Hier ${hm}`;
  return `${d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })} ${hm}`;
}
