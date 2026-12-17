import { DESTINATIONS, REGIONS, type City, type Destination, type Region } from "@/data/destinations";
import { RESTAURANTS, type Restaurant } from "@/data/restaurants";
import type { KType } from "../data";

/** Lower-case, drop niqqud, geresh/quotes and punctuation: "צ׳אנג מאי", "צ'אנג מאי" and "צאנג מאי" are one. */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[֑-ׇ]/g, "")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['"׳״`’?!,.:;()\-–/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** One- or two-letter Hebrew prefixes (ו ה ב ל מ ש כ), so "בקפריסין" finds "קפריסין". */
const PREFIX = /^[והבלמשכ]{1,2}(?=[א-ת]{3,})/;
const unprefix = (w: string) => w.replace(PREFIX, "");

/** Words that describe what people want but name no place. They are dropped before matching places. */
const FILLER = new Set(
  ["כשר", "כשרה", "כשרים", "כשרות", "אוכל", "מסעדה", "מסעדות", "מלון", "מלונות", "איפה", "יש", "את", "של", "עם", "ליד", "באזור", "אזור", "מה", "אפשר", "לאכול", "חופשה", "טיול", "kosher", "food", "restaurant", "restaurants", "in", "the", "near"].map(norm),
);
const TYPE_WORDS: [KType, string[]][] = [
  ["בשרי", ["בשרי", "בשר", "בשרית", "בשריות", "meat", "גריל", "שיפודים"]],
  ["חלבי", ["חלבי", "חלב", "חלבית", "חלביות", "dairy", "פיצה", "פיצריה", "pizza"]],
  ["פרווה", ["פרווה", "פרוה", "parve", "pareve", "דגים", "fish"]],
];
const REGION_WORDS: [Region, string[]][] = [
  ["אירופה", ["אירופה", "europe", "אירופא"]],
  ["אסיה", ["אסיה", "asia", "המזרח הרחוק", "מזרח רחוק"]],
  ["המזרח התיכון", ["המזרח התיכון", "מזרח תיכון", "המפרץ", "middle east"]],
];

/** Edit distance, capped: enough to forgive one or two typos ("תאילנר", "atens"). */
function lev(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
const allowed = (w: string) => (w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0);

/**
 * How well a typed phrase names a place spelled `alias`.
 * 100 exact · 85 typed the start of it · 75 phrase contains it · 55 a typo away (fuzzy).
 */
function scoreAlias(phrases: string[], alias: string): { s: number; fuzzy: boolean } {
  let s = 0;
  let fuzzy = false;
  for (const p of phrases) {
    if (!p) continue;
    if (p === alias) return { s: 100, fuzzy: false };
    if (p.length >= 2 && alias.startsWith(p)) s = Math.max(s, 85);
    else if (alias.length >= 3 && (` ${p} `.includes(` ${alias} `) || p.includes(alias))) s = Math.max(s, 75);
    else if (p.length >= 3 && alias.includes(p)) s = Math.max(s, 60);
    else {
      const d = lev(p, alias, allowed(alias));
      if (d <= allowed(alias) && s < 55) {
        s = 55;
        fuzzy = true;
      }
    }
  }
  return { s, fuzzy: fuzzy && s === 55 };
}

type PlaceIndex = { dest: Destination; city?: City; aliases: string[] };
const PLACES: PlaceIndex[] = DESTINATIONS.flatMap((d) => [
  { dest: d, aliases: [...new Set([d.name, d.en, ...d.aliases].map(norm))] },
  ...d.cities.filter((c) => norm(c.name) !== norm(d.name)).map((c) => ({ dest: d, city: c, aliases: [...new Set([c.name, ...c.aliases].map(norm))] })),
]);

/** A restaurant's city as written in the data may be a variant ("Koh Samui"); map it to the destination's city. */
const cityOf = (r: Restaurant) => {
  const d = DESTINATIONS.find((x) => x.name === r.country);
  const n = norm(r.city ?? "");
  return d?.cities.find((c) => [c.name, ...c.aliases].some((a) => norm(a) === n))?.name ?? r.city ?? "";
};
const REST_INDEX = RESTAURANTS.map((r) => ({ r, city: cityOf(r), name: norm(r.name ?? ""), all: norm([r.name, r.city, r.country, r.description].join(" ")) }));

export const restaurantsIn = (country: string) => RESTAURANTS.filter((r) => r.country === country);
export const citiesWithRestaurants = (country: string) => {
  const m = new Map<string, number>();
  REST_INDEX.filter((x) => x.r.country === country).forEach((x) => m.set(x.city, (m.get(x.city) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

export type PlaceHit = { dest: Destination; city?: City; score: number; fuzzy: boolean; count: number };
export type SearchResult = {
  /** Countries and cities the query names, best first. */
  places: PlaceHit[];
  /** Restaurants in the named places (and of the named type), or whose name matches. */
  restaurants: Restaurant[];
  type?: KType;
  region?: Region;
  /** Codes of the destinations to show in the grid. */
  codes: Set<string>;
  /** True when the only matches are typo corrections ("did you mean"). */
  onlyFuzzy: boolean;
  /** The place searched instead of a misspelled one. */
  corrected?: string;
};

export function searchWorld(raw: string): SearchResult {
  let q = ` ${norm(raw)} `;
  let type: KType | undefined;
  let region: Region | undefined;

  // Pull out the type and region words first ("מסעדה בשרית באירופה").
  for (const [t, ws] of TYPE_WORDS)
    for (const w of ws.map(norm)) {
      const re = new RegExp(` [והבלמשכ]{0,2}${w} `);
      if (re.test(q)) {
        type = t;
        q = q.replace(re, " ");
      }
    }
  for (const [rg, ws] of REGION_WORDS)
    for (const w of ws.map(norm)) {
      const re = new RegExp(` [והבלמשכ]{0,2}${w} `);
      if (re.test(q)) {
        region = rg;
        q = q.replace(re, " ");
      }
    }

  const words = norm(q).split(" ").filter((w) => w && !FILLER.has(w) && !FILLER.has(unprefix(w)));
  const phrase = words.join(" ");
  const phraseBase = words.map(unprefix).join(" ");
  // The whole phrase, each word, and each pair of words (for two-word places like "קו סמוי", "איה נאפה").
  const phrases = [...new Set([phrase, phraseBase, ...words, ...words.map(unprefix), ...words.slice(1).map((w, i) => `${words[i]} ${w}`), ...words.slice(1).map((w, i) => `${unprefix(words[i])} ${w}`)])].filter((p) => p && (p.length > 2 || p === phrase));

  const places: PlaceHit[] = [];
  if (phrases.length) {
    for (const p of PLACES) {
      let best = { s: 0, fuzzy: false };
      for (const a of p.aliases) {
        const r = scoreAlias(phrases, a);
        if (r.s > best.s) best = r;
      }
      if (!best.s) continue;
      const count = REST_INDEX.filter((x) => x.r.country === p.dest.name && (!p.city || x.city === p.city.name) && (!type || x.r.type === type)).length;
      // A city match outranks its own country's weaker match; restaurants on the ground break ties.
      places.push({ dest: p.dest, city: p.city, score: best.s + (p.city ? 1 : 2) + Math.min(count, 9) / 10, fuzzy: best.fuzzy, count });
    }
  }
  places.sort((a, b) => b.score - a.score);

  const exactPlaces = places.filter((p) => !p.fuzzy && p.score >= 70);
  // Nothing spelled right but one clear typo fix ("תאילנר")? Search for the fix and say so.
  const corrected = !exactPlaces.length && places.length > 0 && places[0].fuzzy && (places.length === 1 || places[1].score < places[0].score - 0.5) ? places[0] : undefined;
  const strong = exactPlaces.length ? exactPlaces : corrected ? [corrected] : [];

  // Restaurants: in the named place; words left over after the place ("שיפודי מרקש קוסמוי") narrow by name.
  const placeWords = new Set(strong.flatMap((p) => PLACES.filter((x) => x.dest === p.dest && x.city === p.city).flatMap((x) => x.aliases.flatMap((a) => [a, ...a.split(" ")]))));
  const nearPlace = (w: string) => [...placeWords].some((a) => a.length > 2 && lev(w, a, allowed(a)) <= allowed(a));
  const rest = words.map(unprefix).filter((w, i) => w.length > 1 && !placeWords.has(w) && !placeWords.has(words[i]) && !(corrected && nearPlace(w)));
  const pool = REST_INDEX.filter((x) => (!type || x.r.type === type) && (!region || DESTINATIONS.find((d) => d.name === x.r.country)?.region === region));
  const inPlace = (x: (typeof REST_INDEX)[number]) => strong.some((p) => p.dest.name === x.r.country && (!p.city || p.city.name === x.city));
  const byName = (x: (typeof REST_INDEX)[number]) => rest.every((w) => x.name.includes(w) || x.all.includes(w));
  let hits: typeof REST_INDEX;
  if (rest.length) {
    const named = pool.filter(byName);
    const local = named.filter(inPlace);
    hits = strong.length && local.length ? local : named;
  } else if (strong.length) hits = pool.filter(inPlace);
  else hits = type ? pool : [];
  const restaurants = hits
    .sort((a, b) => Number(b.r.status === "פעיל") - Number(a.r.status === "פעיל") || Number(b.r.authority === "vaad") - Number(a.r.authority === "vaad"))
    .map((x) => x.r);

  const codes = new Set<string>();
  const shownPlaces = strong.length ? strong : places;
  shownPlaces.forEach((p) => codes.add(p.dest.code));
  restaurants.forEach((r) => codes.add(r.countryCode));
  if (!words.length && region) DESTINATIONS.filter((d) => d.region === region).forEach((d) => codes.add(d.code));
  if (!words.length && type && !region) restaurants.forEach((r) => codes.add(r.countryCode));
  if (region) [...codes].forEach((c) => DESTINATIONS.find((d) => d.code === c)?.region !== region && codes.delete(c));

  return {
    places: shownPlaces.slice(0, 6),
    restaurants,
    type,
    region,
    codes,
    onlyFuzzy: !strong.length && places.length > 0 && places.every((p) => p.fuzzy) && !restaurants.length,
    corrected: corrected ? (corrected.city ? corrected.city.name : corrected.dest.name) : undefined,
  };
}

export { REGIONS };
