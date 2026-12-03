import { DESTINATIONS, type Destination } from "@/data/destinations";

/** "/world/th": the country code in lower case keeps the address short and readable in any language. */
export const countryPath = (d: Destination, city?: string) => `/world/${d.code.toLowerCase()}${city ? `?city=${encodeURIComponent(city)}` : ""}`;
export const findDestination = (code = "") => DESTINATIONS.find((d) => d.code.toLowerCase() === code.toLowerCase());
