/**
 * Loads the content edited in the admin and swaps it into the site's data lists.
 * The lists in src/data stay as the fallback: if the database can't be reached, the site shows them.
 * The last good copy is cached, so returning visitors see fresh content without waiting.
 */
import { supabase } from "./supabase";
import { asset } from "@/components/kasher/data";
import { cleanUrls } from "@/lib/safe-url";
import { RESTAURANTS } from "@/data/restaurants";
import { HOTELS } from "@/data/hotels";
import { PRODUCTS } from "@/data/products";
import { KASHRUT_UPDATES } from "@/data/kashrut-updates";
import { QA } from "@/data/qa";
import { ALL_RABBIS, PRESIDENT, RABBIS } from "@/data/rabbis";
import { RESTAURANT_GEO } from "@/data/restaurant-geo";
import { SUPERMARKETS } from "@/data/supermarkets";
import { PAGE_OVERRIDES } from "@/data/pages";

type Row = { collection: string; id: string; data: Record<string, unknown> };
const CACHE = "kk-content-v1";
const MEDIA_KEYS = new Set(["img", "image", "images", "logo", "photo", "certImg", "pdf"]);

/** Turns stored paths ("images/x.jpg") into URLs the pages can use directly. */
function fixMedia(v: unknown, key = ""): unknown {
  if (typeof v === "string") return MEDIA_KEYS.has(key) && v ? asset(v) : v;
  if (Array.isArray(v)) return v.map((x) => fixMedia(x, key));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fixMedia(x, k)]));
  return v;
}

const replace = <T,>(list: T[], items: unknown[]) => list.splice(0, list.length, ...(items as T[]));

/**
 * The admin leaves empty fields out of a saved item. The pages expect these text fields to exist,
 * so a missing one becomes "" instead of breaking the whole site.
 */
const TEXT_FIELDS: Record<string, string[]> = {
  restaurants: ["name", "city", "country", "description", "rabbi"],
  qa: ["q", "a", "topic", "reviewer", "date"],
  products: ["name", "brand", "category"],
  hotels: ["name", "city", "country"],
  rabbis: ["name"],
  supermarkets: ["name"],
  updates: ["date", "kind", "text"],
};
function normalise(collection: string, d: Record<string, unknown>) {
  for (const k of TEXT_FIELDS[collection] ?? []) if (typeof d[k] !== "string") d[k] = d[k] == null ? "" : String(d[k]);
  if (collection === "updates") {
    if (!d.business || typeof d.business !== "object") d.business = {};
    if (!Array.isArray(d.images)) d.images = [];
  }
  return d;
}

function apply(rows: Row[]) {
  const by: Record<string, Record<string, unknown>[]> = {};
  for (const r of rows) {
    if (!r?.data || typeof r.data !== "object") continue;
    const d = normalise(r.collection, fixMedia(cleanUrls(r.data)) as Record<string, unknown>);
    // A question still waiting for the rabbi's answer is not shown on the site.
    if (r.collection === "qa" && (d.pending === true || !d.a)) continue;
    (by[r.collection] ??= []).push(d);
  }
  // Only swap lists the admin has content for, so an empty table never blanks a page.
  // Lists already moved into the database are authoritative, even when empty.
  const owned = new Set(((by.meta?.find((m) => m.id === "imported")?.collections as string[]) ?? []));
  const has = (c: string) => {
    if (owned.has(c)) by[c] ??= [];
    return owned.has(c) || !!by[c]?.length;
  };
  if (has("restaurants")) {
    replace(RESTAURANTS, by.restaurants);
    for (const r of by.restaurants) {
      const [lat, lon] = [Number(r.lat), Number(r.lon)];
      if (r.lat != null && r.lon != null && !isNaN(lat) && !isNaN(lon)) RESTAURANT_GEO[r.id as string] = r.geoApprox ? [lat, lon, true] : [lat, lon];
    }
  }
  if (has("hotels")) replace(HOTELS, by.hotels);
  if (has("products")) replace(PRODUCTS, by.products);
  if (by.updates) replace(KASHRUT_UPDATES, by.updates);
  if (has("qa")) replace(QA, by.qa);
  if (has("supermarkets")) replace(SUPERMARKETS, by.supermarkets);
  for (const pg of by.pages ?? []) PAGE_OVERRIDES[pg.id as string] = pg;
  if (by.rabbis?.length) {
    const president = by.rabbis.find((r) => r.president === true);
    if (president) Object.assign(PRESIDENT, president);
    replace(RABBIS, by.rabbis.filter((r) => r !== president));
    replace(ALL_RABBIS, [PRESIDENT, ...RABBIS]);
  }
}

async function fetchRows(): Promise<Row[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("content").select("collection,id,data").order("sort", { ascending: true }).limit(5000);
  return error ? null : (data as Row[]);
}

/**
 * Call before the site's pages are imported. Resolves at once from the cache (refreshing it in the
 * background for the next visit), or waits up to `wait` ms for the first load.
 */
export async function loadContent(wait = 1500) {
  if (!supabase || /\/(admin|mashgiach)/.test(location.pathname)) return;
  let cached: string | null = null;
  try {
    cached = localStorage.getItem(CACHE);
    if (cached) apply(JSON.parse(cached));
  } catch {
    cached = null;
  }
  // True once the page has rendered; data arriving after that needs a re-render.
  let shown = false;
  const fresh = fetchRows().then((rows) => {
    if (!rows || !rows.length) return;
    const json = JSON.stringify(rows);
    if (json === cached) return;
    try {
      localStorage.setItem(CACHE, json);
    } catch {
      /* storage full: fine, just no cache */
    }
    // Pages build their search indexes once, so late data waits for the next visit (it is cached now).
    if (!shown) apply(rows);
  });
  if (!cached) await Promise.race([fresh, new Promise((r) => setTimeout(r, wait))]);
  shown = true;
}
