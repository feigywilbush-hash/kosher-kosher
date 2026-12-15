/**
 * What each content type looks like in the admin: its fields, in form order.
 * Field keys may be dotted ("business.name") for nested values.
 */
import { BIZ_CATEGORIES } from "@/data/restaurants";
import { PRODUCT_CATEGORIES } from "@/data/products";
import { QA_TOPICS } from "@/data/qa";
import { UPDATE_KINDS } from "@/data/kashrut-updates";
import { DESTINATIONS } from "@/data/destinations";

export type Option = { value: string; label: string };

export type Field =
  | { key: string; label: string; type: "text" | "textarea" | "date" | "url" | "tel" | "email"; help?: string; required?: boolean; wide?: boolean }
  | { key: string; label: string; type: "number"; help?: string; min?: number; max?: number; step?: number }
  | { key: string; label: string; type: "select"; options: Option[]; help?: string; required?: boolean; allowEmpty?: boolean }
  | { key: string; label: string; type: "bool"; help?: string }
  | { key: string; label: string; type: "tags"; help?: string; wide?: boolean }
  | { key: string; label: string; type: "image" | "pdf"; folder: string; help?: string }
  | { key: string; label: string; type: "images"; folder: string; help?: string }
  | { key: string; label: string; type: "list"; fields: Field[]; itemLabel: string; help?: string }
  /** Picks an item of another collection; stores its title (e.g. the mashgiach's name). */
  | { key: string; label: string; type: "ref"; collection: CollectionId; help?: string };

export type Section = { title: string; fields: Field[] };

export type Collection = {
  id: CollectionId;
  label: string;
  /** One item, for buttons ("הוספת מסעדה"). */
  single: string;
  /** Key of the field shown as the row title in the list. */
  titleKey: string;
  /** Keys shown as small grey text under the title. */
  subKeys: string[];
  /** Image key shown as a thumbnail in the list, if any. */
  thumbKey?: string;
  sections: Section[];
  /** Fields offered as filters above the list, in this order. */
  filters?: string[];
  /** Values a new item starts with. */
  blank: () => Record<string, unknown>;
};

export type CollectionId = "restaurants" | "hotels" | "products" | "updates" | "qa" | "rabbis" | "supermarkets" | "mashgichim" | "pages";

const opts = (xs: readonly string[]): Option[] => xs.map((x) => ({ value: x, label: x }));

const COUNTRY_OPTS: Option[] = DESTINATIONS.map((d) => ({ value: d.name, label: d.name }));
const COUNTRY_CODE_OPTS: Option[] = DESTINATIONS.map((d) => ({ value: d.code, label: `${d.name} (${d.code})` }));
const K_TYPES = opts(["בשרי", "חלבי", "פרווה"]);
const LEVELS = opts(["כשר", "מהדרין"]);
const AUTHORITY: Option[] = [
  { value: "vaad", label: "בהשגחת הוועד" },
  { value: "recommended", label: "מומלץ על ידי הוועד" },
];

const today = () => new Date().toISOString().slice(0, 10);

export const COLLECTIONS: Collection[] = [
  {
    id: "restaurants",
    filters: ["country", "city", "category", "type", "level", "status", "authority", "mashgiach"],
    label: "מסעדות ועסקים",
    single: "עסק",
    titleKey: "name",
    subKeys: ["city", "country", "status"],
    thumbKey: "img",
    blank: () => ({ category: "מסעדה", type: "בשרי", level: "כשר", status: "פעיל", authority: "vaad", updates: [] }),
    sections: [
      {
        title: "פרטי העסק",
        fields: [
          { key: "name", label: "שם העסק", type: "text", required: true },
          { key: "category", label: "סוג עסק", type: "select", options: BIZ_CATEGORIES.map((c) => ({ value: c.id, label: c.id })) },
          { key: "description", label: "תיאור", type: "textarea", wide: true },
          { key: "img", label: "תמונה ראשית", type: "image", folder: "images/restaurants" },
        ],
      },
      {
        title: "מיקום",
        fields: [
          { key: "country", label: "מדינה", type: "select", options: COUNTRY_OPTS, required: true },
          { key: "city", label: "עיר", type: "text", required: true, help: "כמו שהיא כתובה בעמוד המדינה, כדי שהסינון לפי אזור ימצא אותה" },
          { key: "address", label: "כתובת", type: "text", wide: true },
          { key: "maps", label: "קישור לגוגל מפות", type: "url" },
          { key: "lat", label: "קו רוחב (lat) למפה", type: "number", step: 0.000001, help: "מגוגל מפות: קליק ימני על המקום, המספר הראשון" },
          { key: "lon", label: "קו אורך (lon) למפה", type: "number", step: 0.000001, help: "המספר השני" },
          { key: "geoApprox", label: "מיקום משוער (רק העיר ידועה)", type: "bool" },
        ],
      },
      {
        title: "יצירת קשר",
        fields: [
          { key: "phone", label: "טלפון", type: "tel" },
          { key: "whatsapp", label: "וואטסאפ", type: "tel" },
          { key: "hours", label: "שעות פתיחה", type: "text", wide: true },
          { key: "wolt", label: "קישור ל-Wolt", type: "url" },
          { key: "website", label: "אתר העסק", type: "url" },
        ],
      },
      {
        title: "כשרות",
        fields: [
          { key: "type", label: "בשרי / חלבי / פרווה", type: "select", options: K_TYPES },
          { key: "level", label: "רמת כשרות", type: "select", options: LEVELS },
          { key: "status", label: "סטטוס", type: "select", options: opts(["פעיל", "בבדיקה"]) },
          { key: "authority", label: "קשר לוועד", type: "select", options: AUTHORITY },
          { key: "supervisor", label: "גוף משגיח", type: "text" },
          { key: "rabbi", label: "רב אחראי", type: "text" },
          { key: "mashgiach", label: "משגיח", type: "ref", collection: "mashgichim", help: "מתוך רשימת המשגיחים" },
          { key: "mashgiachPhone", label: "טלפון המשגיח", type: "tel" },
          { key: "supervisionType", label: "סוג פיקוח", type: "text" },
          { key: "certValidUntil", label: "תעודה בתוקף עד", type: "text" },
          { key: "certImg", label: "תמונת תעודת הכשרות", type: "image", folder: "images/restaurants/certs" },
        ],
      },
      {
        title: "הודעות המשגיח",
        fields: [
          {
            key: "updates",
            label: "הודעות",
            type: "list",
            itemLabel: "הודעה",
            help: "שעות, סגירות ושינויים בכשרות. האחרונה למעלה.",
            fields: [
              { key: "date", label: "תאריך", type: "date" },
              { key: "text", label: "נוסח ההודעה", type: "textarea", wide: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "hotels",
    filters: ["country", "city", "kosherScope", "level", "authority"],
    label: "מלונות",
    single: "מלון",
    titleKey: "name",
    subKeys: ["city", "country", "kosherScope"],
    thumbKey: "img",
    blank: () => ({ kosherScope: "מלון כשר", authority: "vaad", level: "כשר" }),
    sections: [
      {
        title: "פרטי המלון",
        fields: [
          { key: "name", label: "שם המלון", type: "text", required: true },
          { key: "stars", label: "כוכבים", type: "number", min: 1, max: 5 },
          { key: "description", label: "תיאור", type: "textarea", wide: true },
          { key: "img", label: "תמונה", type: "image", folder: "images/hotels" },
        ],
      },
      {
        title: "מיקום וקשר",
        fields: [
          { key: "country", label: "מדינה", type: "select", options: COUNTRY_OPTS, required: true },
          { key: "city", label: "עיר", type: "text" },
          { key: "address", label: "כתובת", type: "text", wide: true },
          { key: "phone", label: "טלפון", type: "tel" },
          { key: "whatsapp", label: "וואטסאפ", type: "tel" },
          { key: "website", label: "אתר", type: "url" },
          { key: "maps", label: "קישור לגוגל מפות", type: "url" },
        ],
      },
      {
        title: "כשרות",
        fields: [
          { key: "kosherScope", label: "מה כשר", type: "select", options: opts(["מלון כשר", "מטבח כשר", "מסעדה כשרה במלון", "ארוחות כשרות בהזמנה"]) },
          { key: "type", label: "בשרי / חלבי / פרווה", type: "select", options: K_TYPES, allowEmpty: true },
          { key: "level", label: "רמת כשרות", type: "select", options: LEVELS, allowEmpty: true },
          { key: "authority", label: "קשר לוועד", type: "select", options: AUTHORITY },
          { key: "supervisor", label: "גוף משגיח", type: "text" },
          { key: "rabbi", label: "רב אחראי", type: "text" },
          { key: "restaurantIds", label: "מסעדות בתוך המלון (מזהים)", type: "tags" },
        ],
      },
    ],
  },
  {
    id: "products",
    filters: ["country", "category", "kosherType", "level", "passover", "stores"],
    label: "מוצרים",
    single: "מוצר",
    titleKey: "name",
    subKeys: ["brand", "category", "country"],
    thumbKey: "image",
    blank: () => ({ kosherType: "פרווה", level: "כשר", country: "תאילנד", barcodes: [], notes: [], stores: [], certification: "" }),
    sections: [
      {
        title: "פרטי המוצר",
        fields: [
          { key: "name", label: "שם המוצר", type: "text", required: true },
          { key: "brand", label: "מותג", type: "text" },
          { key: "category", label: "קטגוריה", type: "select", options: opts(PRODUCT_CATEGORIES) },
          { key: "country", label: "מדינה", type: "select", options: COUNTRY_OPTS },
          { key: "image", label: "תמונת המוצר", type: "image", folder: "images/products" },
          { key: "barcodes", label: "ברקודים", type: "tags", help: "ספרות בלבד. ברקוד לכל גודל אריזה." },
        ],
      },
      {
        title: "כשרות",
        fields: [
          { key: "kosherType", label: "חלבי / פרווה / בשרי", type: "select", options: opts(["חלבי", "פרווה", "בשרי"]) },
          { key: "level", label: "רמת כשרות", type: "select", options: LEVELS },
          { key: "certification", label: "סמל כשרות על האריזה", type: "text", help: "למשל OU. ריק אם אין." },
          { key: "approvedBy", label: "מי אישר", type: "text", help: "ריק = ועד רבני אירופה" },
          { key: "passover", label: "כשר לפסח", type: "bool" },
        ],
      },
      {
        title: "איפה קונים",
        fields: [
          { key: "stores", label: "רשתות שמוכרות", type: "tags", help: "השמות כמו בעמוד הסופרמרקטים" },
          { key: "notes", label: "הערות", type: "tags", wide: true },
        ],
      },
    ],
  },
  {
    id: "updates",
    filters: ["kind", "business.country", "business.type"],
    label: "עדכוני כשרות",
    single: "עדכון",
    titleKey: "business.name",
    subKeys: ["date", "kind"],
    blank: () => ({ date: today(), kind: "new", business: {}, publisher: "הרב ידידיה כהן, נשיא ועד רבני אירופה", images: [] }),
    sections: [
      {
        title: "העדכון",
        fields: [
          { key: "date", label: "תאריך", type: "date", required: true },
          { key: "kind", label: "סוג העדכון", type: "select", options: UPDATE_KINDS.map((k) => ({ value: k.id, label: k.label })) },
          { key: "text", label: "נוסח העדכון", type: "textarea", wide: true },
          { key: "publisher", label: "מפרסם", type: "text", wide: true },
          { key: "images", label: "תמונות", type: "images", folder: "images/updates", help: "תעודה, תווית אזהרה או תמונת העסק" },
        ],
      },
      {
        title: "העסק",
        fields: [
          { key: "business.name", label: "שם העסק", type: "text", required: true },
          { key: "business.type", label: "סוג", type: "text", help: "מסעדה, מלון, קייטרינג, מוצר..." },
          { key: "business.city", label: "עיר", type: "text" },
          { key: "business.country", label: "מדינה", type: "text" },
          { key: "business.restaurantId", label: "מזהה העסק באתר", type: "text", help: "אם מלא, שם העסק יקשר לעמוד שלו" },
        ],
      },
    ],
  },
  {
    id: "qa",
    filters: ["topic", "pending", "reviewer"],
    label: "שאלות ותשובות",
    single: "שאלה",
    titleKey: "q",
    subKeys: ["topic", "date"],
    blank: () => ({ topic: QA_TOPICS[0], date: today(), pending: false, keywords: [] }),
    sections: [
      {
        title: "השאלה",
        fields: [
          { key: "q", label: "השאלה", type: "textarea", required: true, wide: true },
          { key: "a", label: "התשובה", type: "textarea", required: true, wide: true },
          { key: "topic", label: "נושא", type: "select", options: opts(QA_TOPICS) },
          { key: "date", label: "תאריך עדכון", type: "date" },
          { key: "reviewer", label: "הרב שענה", type: "text", wide: true },
          { key: "keywords", label: "מילות חיפוש", type: "tags", wide: true },
          { key: "image", label: "תמונה לתשובה", type: "image", folder: "images/qa" },
          { key: "pending", label: "ממתין לאישור רב (לא מוצג באתר)", type: "bool" },
        ],
      },
    ],
  },
  {
    id: "rabbis",
    filters: ["group", "countries"],
    label: "רבנים ומשגיחים",
    single: "רב",
    titleKey: "name",
    subKeys: ["title"],
    thumbKey: "photo",
    blank: () => ({ group: "rabbis", certifications: [], regions: [], countries: [], responsibilities: [] }),
    sections: [
      {
        title: "פרטים",
        fields: [
          { key: "name", label: "שם מלא", type: "text", required: true },
          { key: "initials", label: "ראשי תיבות", type: "text", help: "מוצגים כשאין תמונה" },
          { key: "title", label: "תפקיד", type: "text", wide: true },
          { key: "group", label: "קבוצה", type: "select", options: [{ value: "rabbis", label: "רבני הארגון" }, { value: "supervision", label: "משגיחים ומפקחים" }] },
          { key: "president", label: "נשיא הוועד (מוצג בנפרד למעלה)", type: "bool" },
          { key: "photo", label: "תמונה", type: "image", folder: "images/rabbis" },
          { key: "bio", label: "קצת עליו", type: "textarea", wide: true },
        ],
      },
      {
        title: "העמוד האישי",
        fields: [
          { key: "regions", label: "אזורים (תגיות)", type: "tags" },
          { key: "countries", label: "מדינות פעילות", type: "tags" },
          { key: "responsibilities", label: "תחומי אחריות", type: "tags", wide: true },
          {
            key: "certifications",
            label: "הסמכות",
            type: "list",
            itemLabel: "הסמכה",
            help: "רק הסמכות שהוועד אישר לפרסום",
            fields: [
              { key: "title", label: "שם ההסמכה", type: "text", wide: true },
              { key: "note", label: "הערה", type: "text", wide: true },
              { key: "image", label: "צילום התעודה", type: "image", folder: "images/rabbis/certs" },
              { key: "pdf", label: "קובץ PDF", type: "pdf", folder: "docs" },
              { key: "video", label: "קישור לסרטון (יוטיוב)", type: "url", wide: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "supermarkets",
    filters: ["country"],
    label: "סופרמרקטים",
    single: "רשת",
    titleKey: "name",
    subKeys: ["country"],
    thumbKey: "logo",
    blank: () => ({ country: "תאילנד" }),
    sections: [
      {
        title: "הרשת",
        fields: [
          { key: "name", label: "שם הרשת", type: "text", required: true },
          { key: "country", label: "מדינה", type: "select", options: COUNTRY_OPTS },
          { key: "description", label: "תיאור", type: "textarea", wide: true },
          { key: "productKeyword", label: "מילת זיהוי בהערות המוצרים", type: "text", help: "למשל Makro" },
          { key: "website", label: "אתר", type: "url" },
          { key: "logo", label: "לוגו", type: "image", folder: "images/supermarkets" },
        ],
      },
    ],
  },
  {
    id: "mashgichim",
    filters: ["active", "countries", "cities", "rabbi"],
    label: "משגיחי כשרות",
    single: "משגיח",
    titleKey: "name",
    subKeys: ["cities", "countries", "active"],
    thumbKey: "photo",
    blank: () => ({ active: true, countries: [], cities: [], languages: [] }),
    sections: [
      {
        title: "פרטים",
        fields: [
          { key: "name", label: "שם מלא", type: "text", required: true },
          { key: "active", label: "פעיל", type: "bool" },
          { key: "photo", label: "תמונה", type: "image", folder: "images/mashgichim" },
          { key: "role", label: "תפקיד", type: "select", options: opts(["משגיח", "משגיח קבוע", "מפקח", "משגיח אזורי"]), allowEmpty: true },
          { key: "rabbi", label: "הרב הממונה", type: "ref", collection: "rabbis" },
          { key: "notes", label: "הערות פנימיות", type: "textarea", wide: true, help: "לא מוצג באתר" },
        ],
      },
      {
        title: "יצירת קשר",
        fields: [
          { key: "phone", label: "טלפון", type: "tel" },
          { key: "whatsapp", label: "וואטסאפ", type: "tel" },
          { key: "email", label: "אימייל (לכניסה לממשק המשגיחים)", type: "email", help: "המשגיח נרשם בכתובת /mashgiach עם המייל הזה, ומיד רואה את העסקים שלו" },
          { key: "showPhone", label: "להציג את הטלפון בעמודי העסקים שלו", type: "bool" },
        ],
      },
      {
        title: "אזור פעילות",
        fields: [
          { key: "countries", label: "מדינות", type: "tags" },
          { key: "cities", label: "ערים", type: "tags" },
          { key: "languages", label: "שפות", type: "tags" },
        ],
      },
      {
        title: "הסמכות",
        fields: [
          { key: "certExpires", label: "תעודת השגחה בתוקף עד", type: "date" },
          {
            key: "certifications",
            label: "תעודות",
            type: "list",
            itemLabel: "תעודה",
            fields: [
              { key: "title", label: "שם התעודה", type: "text", wide: true },
              { key: "image", label: "צילום", type: "image", folder: "images/mashgichim/certs" },
              { key: "pdf", label: "PDF", type: "pdf", folder: "docs" },
            ],
          },
        ],
      },
    ],
  },
];

export const byId = (id: string) => COLLECTIONS.find((c) => c.id === id);

/** Reads a dotted key. */
export const getPath = (o: Record<string, unknown>, key: string): unknown =>
  key.split(".").reduce<unknown>((v, k) => (v && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined), o);

/** Returns a copy of o with the dotted key set. */
export function setPath(o: Record<string, unknown>, key: string, value: unknown): Record<string, unknown> {
  const [head, ...rest] = key.split(".");
  if (!rest.length) return { ...o, [head]: value };
  const inner = (o[head] && typeof o[head] === "object" ? o[head] : {}) as Record<string, unknown>;
  return { ...o, [head]: setPath(inner, rest.join("."), value) };
}

export const labelOf = (f: Field, v: unknown) =>
  f.type === "select" ? f.options.find((o) => o.value === v)?.label ?? String(v ?? "") : String(v ?? "");
