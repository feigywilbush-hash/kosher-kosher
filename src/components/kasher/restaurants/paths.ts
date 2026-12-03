import { RESTAURANTS, type Restaurant } from "@/data/restaurants";

/** Short, stable URL key: the last 6 characters of the id (also the photo's file name). */
export const restaurantSlug = (r: Restaurant) => r.id.slice(-6);
export const restaurantPath = (r: Restaurant) => `/restaurants/${restaurantSlug(r)}`;

const BY_SLUG = new Map(RESTAURANTS.map((r) => [restaurantSlug(r), r]));
export const findRestaurant = (slug = "") => BY_SLUG.get(slug.toLowerCase());

/** Same city first, then the rest of the country (active places before ones under review). */
export function nearbyRestaurants(r: Restaurant, n = 4) {
  const score = (x: Restaurant) => (x.city === r.city ? 0 : 2) + (x.status === "פעיל" ? 0 : 1);
  return RESTAURANTS.filter((x) => x.id !== r.id && x.country === r.country)
    .sort((a, b) => score(a) - score(b))
    .slice(0, n);
}
