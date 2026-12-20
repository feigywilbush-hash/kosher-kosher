import { DESTINATIONS, type City, type Destination } from "@/data/destinations";

/** "bangkok", "koh-samui": the city's first Latin name, so the address reads well in Google and when shared. */
export const citySlug = (c: City) => {
  const latin = c.aliases.find((a) => /^[a-z][a-z .'-]*$/i.test(a)) ?? c.name;
  return latin.toLowerCase().trim().replace(/['.]/g, "").replace(/\s+/g, "-");
};

export const findCity = (d: Destination, slugOrName = "") => {
  const s = decodeURIComponent(slugOrName).toLowerCase();
  return d.cities.find((c) => citySlug(c) === s || c.name === s);
};

/**
 * "/world/th" for a country, "/world/th/bangkok" for one of its cities.
 * Each city has its own address (not "?city="), so Google can list "kosher restaurants in Bangkok" as its own page.
 */
export const countryPath = (d: Destination, city?: string) => {
  const base = `/world/${d.code.toLowerCase()}`;
  if (!city) return base;
  const c = d.cities.find((x) => x.name === city);
  return c ? `${base}/${citySlug(c)}` : `${base}?city=${encodeURIComponent(city)}`;
};
export const findDestination = (code = "") => DESTINATIONS.find((d) => d.code.toLowerCase() === code.toLowerCase());
