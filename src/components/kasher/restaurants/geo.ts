import { RESTAURANTS, type Restaurant } from "@/data/restaurants";
import { RESTAURANT_GEO } from "@/data/restaurant-geo";
import { t, tf } from "@/i18n";

export type Point = { lat: number; lon: number; approx: boolean };

/**
 * Where the restaurant goes on the map. Approximate ones share their area's centre,
 * so each gets its own small, fixed offset (about 150–300 m) to keep the pins apart.
 */
export function restaurantPoint(r: Restaurant): Point | null {
  const g = RESTAURANT_GEO[r.id];
  if (!g) return null;
  const [lat, lon, approx] = g;
  if (!approx) return { lat, lon, approx: false };
  const i = RESTAURANTS.filter((x) => RESTAURANT_GEO[x.id]?.[2] && RESTAURANT_GEO[x.id][0] === lat).findIndex((x) => x.id === r.id);
  const a = i * 2.39996; // golden angle
  const d = 0.0014 + 0.0006 * (i % 3);
  return { lat: lat + d * Math.sin(a), lon: lon + (d * Math.cos(a)) / Math.cos((lat * Math.PI) / 180), approx: true };
}

export function km(a: [number, number], b: [number, number]) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export const fmtKm = (n: number) => (n < 1 ? tf("{a} מ׳", { a: t(Math.round(n * 1000)) }) : n < 100 ? tf("{a} ק״מ", { a: t(n.toFixed(1)) }) : tf("{a} ק״מ", { a: t(Math.round(n)) }));
