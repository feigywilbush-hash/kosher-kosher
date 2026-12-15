/**
 * Public kashrut notices on the "עדכוני כשרות" page: new certificates, renewals, suspensions, removals and public warnings.
 * Add new notices at any position; the page sorts them newest first. Date as YYYY-MM-DD.
 * restaurantId (optional): the restaurant's id in data/restaurants.ts, so the business name links to its page.
 */
export type UpdateKind = "new" | "renewal" | "suspension" | "removal" | "warning";

export type KashrutUpdate = {
  id: string;
  date: string;
  kind: UpdateKind;
  business: {
    name: string;
    /** מסעדה, מלון, קייטרינג, מוצר... */
    type?: string;
    city?: string;
    country?: string;
    restaurantId?: string;
  };
  /** Who published the notice, e.g. "הרב ידידיה כהן, נשיא ועד רבני אירופה". */
  publisher: string;
  text: string;
  /** Optional pictures (certificate, warning label, the business): under public/images/updates/ or full URLs. Shown small, open full size on click. */
  images?: string[];
};

export const UPDATE_KINDS: { id: UpdateKind; label: string }[] = [
  { id: "new", label: "הענקת כשרות" },
  { id: "renewal", label: "חידוש תעודה" },
  { id: "suspension", label: "השעיית כשרות" },
  { id: "removal", label: "הסרת כשרות" },
  { id: "warning", label: "אזהרה לציבור" },
];

export const KASHRUT_UPDATES: KashrutUpdate[] = [];
