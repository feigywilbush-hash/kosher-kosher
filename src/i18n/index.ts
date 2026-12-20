/**
 * The site's languages. Hebrew is the source language and stays at the existing addresses
 * ("/restaurants"); every other language lives under its own prefix ("/en/restaurants").
 *
 * The texts in the code stay in Hebrew. t("…") looks the Hebrew text up in the current language's
 * dictionary (src/i18n/dict/<code>.json) and falls back to the Hebrew when there is no translation.
 * Only the dictionary of the language being viewed is downloaded, and Hebrew downloads none.
 */
import { fill, lookup, placePhrase, textHash, type Translator } from "./core";

export const LANGS = [
  { code: "he", label: "עברית", short: "עב", dir: "rtl", locale: "he_IL" },
  { code: "en", label: "English", short: "EN", dir: "ltr", locale: "en_US" },
  { code: "fr", label: "Français", short: "FR", dir: "ltr", locale: "fr_FR" },
  { code: "el", label: "Ελληνικά", short: "ΕΛ", dir: "ltr", locale: "el_GR" },
] as const;

export type Lang = (typeof LANGS)[number]["code"];
export const DEFAULT_LANG: Lang = "he";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** The language a site path (without the deploy base) is in: "/en/qa" → "en". */
export function langOfPath(path: string): Lang {
  const first = path.split("/")[1];
  return (LANGS.find((l) => l.code !== DEFAULT_LANG && l.code === first)?.code ?? DEFAULT_LANG) as Lang;
}

/** Removes the language prefix: "/en/qa" → "/qa". */
export function stripLang(path: string) {
  const l = langOfPath(path);
  if (l === DEFAULT_LANG) return path || "/";
  return path.slice(l.length + 1) || "/";
}

/** The same page in another language: ("/qa", "fr") → "/fr/qa". */
export function pathInLang(path: string, l: Lang) {
  const p = stripLang(path);
  if (l === DEFAULT_LANG) return p;
  return p === "/" ? `/${l}/` : `/${l}${p}`;
}

/** Fixed for the life of the page: switching language loads the other language's address. */
export const lang: Lang = typeof window === "undefined" ? DEFAULT_LANG : langOfPath(window.location.pathname.slice(BASE.length));
export const langInfo = LANGS.find((l) => l.code === lang)!;
export const isRtl = langInfo.dir === "rtl";

/** The router's base: the deploy base plus the language prefix, so every site link stays in the language. */
export const routerBase = BASE + (lang === DEFAULT_LANG ? "" : `/${lang}`);

let dict: Record<string, string> = {};
let ready = false;
const queue: (() => void)[] = [];

/**
 * For lists in the code that are only shown (never compared or used as keys): runs fn once the
 * dictionary is in, so the list can translate its own display texts in place. Nothing runs in Hebrew.
 */
export function onLang(fn: () => void) {
  if (lang === DEFAULT_LANG) return;
  if (ready) fn();
  else queue.push(fn);
}

/** Downloads the current language's dictionary (nothing for Hebrew) and sets <html lang dir>. */
export async function loadLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = langInfo.dir;
  if (lang === DEFAULT_LANG) return;
  const load: Record<string, () => Promise<{ default: Record<string, string> }>> = {
    en: () => import("./dict/en.json"),
    fr: () => import("./dict/fr.json"),
    el: () => import("./dict/el.json"),
  };
  try {
    dict = (await load[lang]()).default;
  } catch {
    dict = {};
  }
  ready = true;
  document.title = t(document.title);
  queue.splice(0).forEach((fn) => fn());
}

export { textHash };

/** Translates a Hebrew text into the current language. Unknown texts stay as they are. */
export function t<T>(he: T): T;
export function t(he: unknown) {
  if (lang === DEFAULT_LANG || typeof he !== "string" || !he) return he;
  return lookup(dict, he);
}

/** Translates a text with placeholders: tf("{n} מסעדות", { n: 3 }). */
export function tf(he: string, vars: Record<string, string | number>) {
  return fill(t(he), vars);
}

/** The current language as a translator object (for code shared with the build step, like the country FAQ). */
export const T: Translator = { lang, t: (he: string) => t(he), tf, at: (x: string) => placePhrase(dict, lang, x) };

/** "Rabbi Yedidia Cohen Shlita" → "YC": a person's initials in the current language (Hebrew keeps its own, like "י״כ"). */
export function initialsIn(he: string, heInitials: string) {
  if (lang === DEFAULT_LANG) return heInitials;
  const TITLES = /^(rabbi|rav|harav|hagaon|hagaon|gaon|the|shlita|chlita|grand-rabbin|le|ραβίνος|ραβίνου|γκαόν|ο)$/i;
  const words = t(he)
    .replace(/[()",.]/g, " ")
    .split(/\s+/)
    .filter((w) => w && /^\p{Lu}/u.test(w) && !TITLES.test(w));
  if (!words.length) return heInitials;
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}

/** Number and date formatting in the current language. */
export const numberLocale = lang === "he" ? "he-IL" : lang === "en" ? "en-GB" : lang === "fr" ? "fr-FR" : "el-GR";
