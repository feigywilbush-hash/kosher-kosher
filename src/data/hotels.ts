import type { KType } from "@/components/kasher/data";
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
  kosherScope: "מלון כשר" | "מטבח כשר" | "מסעדה כשרה במלון" | "ארוחות כשרות בהזמנה";
  /** Meat / dairy / parve, when the kitchen is one of them. */
  type?: KType;
  supervisor?: string;
  rabbi?: string;
  level?: "כשר" | "מהדרין";
  authority: Authority;
  /** Ids of restaurants inside the hotel, linked from its card. */
  restaurantIds?: string[];
};

/** Add hotels here. Only places whose kashrut the council has confirmed. */
export const HOTELS: Hotel[] = [
  {
    id: "6aa98aaba1d358f70898c9ca",
    name: "מלון ermss",
    country: "יוון",
    countryCode: "GR",
    city: "אתונה",
    description: "",
    maps: "https://www.google.com/maps/dir/?api=1&destination=%D7%9E%D7%9C%D7%95%D7%9F%20ermss%2C%20%D7%90%D7%AA%D7%95%D7%A0%D7%94%2C%20%D7%99%D7%95%D7%95%D7%9F",
    img: "images/restaurants/98c9ca.webp",
    kosherScope: "מטבח כשר",
    type: "חלבי",
    level: "כשר",
    authority: "vaad",
    supervisor: "ועד רבני אירופה שע״י תפארת ישראל",
    rabbi: "הרב ידידיה כהן שליט\"א",
  },
  {
    id: "brown-paphos-hills",
    name: "Brown Paphos Hills",
    country: "קפריסין",
    countryCode: "CY",
    city: "פאפוס",
    description: "מלון בגרוסקיפו שליד פאפוס, ובו שתי מסעדות כשרות: ארקיע הבשרית ובראון קיצ'ן החלבית.",
    address: "Pafiana, Geroskipou 8200, Cyprus",
    website: "https://brownhotels.com/paphos-hills-hotel",
    maps: "https://www.google.com/maps/search/?api=1&query=Brown%20Paphos%20Hills%20Geroskipou",
    kosherScope: "מסעדה כשרה במלון",
    authority: "vaad",
    restaurantIds: ["6aa7eeef5786b8faf635e4c6", "6aa7eeef5786b8faf635e4c7"],
  },
];
