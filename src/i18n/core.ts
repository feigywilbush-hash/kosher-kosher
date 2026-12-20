/**
 * Dictionary lookup shared by the site (src/i18n/index.ts) and the search-engine build step
 * (seo/prerender.ts), so both translate a text the same way. No browser code here.
 */
export type Dictionary = Record<string, string>;

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Texts that come from the admin (restaurant descriptions, answers) are keyed in the dictionary by a
 * short hash of their Hebrew ("#1a2b3c4d") instead of the whole text. FNV-1a, 32 bit.
 */
export function textHash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return "#" + (h >>> 0).toString(16).padStart(8, "0");
}

/** Looks a Hebrew text up in a dictionary. Unknown texts stay as they are. */
const normed = new WeakMap<Dictionary, Map<string, string>>();
/** The dictionary with whitespace-normalized keys, so a text that wraps differently still matches. */
function byNorm(dict: Dictionary) {
  let m = normed.get(dict);
  if (!m) normed.set(dict, (m = new Map(Object.entries(dict).map(([k, v]) => [norm(k), v]))));
  return m;
}

export function lookup(dict: Dictionary, he: string) {
  const hit = dict[he] ?? dict[textHash(he)] ?? byNorm(dict).get(norm(he));
  if (hit !== undefined) return hit;
  // Lists joined with " · " (city lists) translate item by item.
  if (he.includes(" · ")) return he.split(" · ").map((x) => dict[x] ?? x).join(" · ");
  return he;
}

/** Fills placeholders: fill("{n} מסעדות", { n: 3 }). */
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

/** "A, B and C" in each language; Hebrew joins the last item with "ו" (with a hyphen before a Latin name). */
export function joinList(xs: string[], lang: string) {
  if (xs.length < 2) return xs.join("");
  const head = xs.slice(0, -1).join(", ");
  const last = xs[xs.length - 1];
  if (lang === "he") return `${head} ו${/^[A-Za-z0-9]/.test(last) ? "-" : ""}${last}`;
  const and = lang === "fr" ? "et" : lang === "el" ? "και" : "and";
  return `${head} ${and} ${last}`;
}

/**
 * "in <place>": Hebrew glues "ב" to the name ("באתונה"); other languages take the phrase from the
 * dictionary ("בתאילנד" → "en Thaïlande", "στην Ταϊλάνδη"), or else the general "ב{a}" ("in {a}").
 */
export function placePhrase(dict: Dictionary, lang: string, place: string) {
  if (lang === "he") return `ב${place}`;
  return dict[`ב${place}`] ?? fill(lookup(dict, "ב{a}"), { a: lookup(dict, place) });
}

/** A translator for one language: t(he), tf(he, vars) and at(place). Hebrew passes through unchanged. */
export type Translator = {
  lang: string;
  t: (he: string) => string;
  tf: (he: string, vars: Record<string, string | number>) => string;
  /** "in <place>" in the language, for templates: tf("כשרות ב{a}", { a: t(x), in: at(x) }). */
  at: (place: string) => string;
};
export function makeTranslator(lang: string, dict: Dictionary): Translator {
  const t = (he: string) => (lang === "he" || !he ? he : lookup(dict, he));
  return { lang, t, tf: (he, vars) => fill(t(he), vars), at: (x) => placePhrase(dict, lang, x) };
}
