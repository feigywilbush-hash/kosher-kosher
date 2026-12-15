import type { Authority } from "./restaurants";

/** A kosher hotel (or a hotel with a kosher kitchen), shown on its country's page under the restaurants. */
export type Hotel = {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  /** Must match a city name (or alias) of the destination, so the area filter finds it. */
  city: string;
  description: string;
  address?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  /** Google Maps link. */
  maps?: string;
  /** Path under public/ (e.g. "images/hotels/x.jpg"); empty shows the branded placeholder. */
  img?: string;
  stars?: number;
  /** What is kosher: the whole hotel, a kosher restaurant inside it, or meals on request. */
  kosherScope: "מלון כשר" | "מסעדה כשרה במלון" | "ארוחות כשרות בהזמנה";
  level?: "כשר" | "מהדרין";
  authority: Authority;
  /** Ids of restaurants inside the hotel, linked from its card. */
  restaurantIds?: string[];
};

/** Add hotels here. Only places whose kashrut the council has confirmed. */
export const HOTELS: Hotel[] = [];
