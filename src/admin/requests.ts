/**
 * Requests sent by visitors from the site's forms. Each kind knows which content type
 * it turns into once approved, and how to prefill that item from the form.
 */
import type { CollectionId } from "./schema";

export type RequestKind = "restaurant" | "hotel" | "supermarket" | "product" | "question" | "report" | "contact" | "message";
export type RequestStatus = "new" | "approved" | "rejected" | "handled";

export type SiteRequest = {
  id: string;
  kind: RequestKind;
  status: RequestStatus;
  createdAt: string;
  /** The form's fields as the visitor filled them. */
  data: Record<string, string>;
  contact: { name?: string; phone?: string; email?: string };
  /** Uploaded pictures or files (URLs). */
  files?: string[];
  /** The same files as stored (private paths), for publishing them on approval. */
  paths?: string[];
  /** Internal note, or the reason for a rejection. */
  adminNote?: string;
  /** Id of the content item created from it. */
  resultId?: string;
  handledAt?: string;
  /** The mashgiach's answer to a visitor's message. */
  reply?: string;
  repliedBy?: string;
};

type KindInfo = {
  label: string;
  /** Content type created on approval; none for reports, which are only handled. */
  target?: CollectionId;
  /** Field labels for showing the form data. */
  fields: Record<string, string>;
  /** Builds the new content item from the request. */
  toItem?: (r: SiteRequest) => Record<string, unknown>;
};

export const KINDS: Record<RequestKind, KindInfo> = {
  restaurant: {
    label: "הצטרפות מסעדה",
    target: "restaurants",
    fields: { name: "שם המסעדה", country: "מדינה", city: "עיר", address: "כתובת", type: "סוג", kashrut: "כשרות קיימת", notes: "הערות" },
    toItem: (r) => ({
      name: r.data.name, country: r.data.country, city: r.data.city, address: r.data.address,
      type: r.data.type || "בשרי", phone: r.contact.phone, status: "בבדיקה", description: r.data.notes ?? "",
      img: r.files?.[0] ?? "",
    }),
  },
  hotel: {
    label: "הצעת מלון",
    target: "hotels",
    fields: { name: "שם המלון", country: "מדינה", city: "עיר", kosherScope: "מה כשר", website: "אתר", notes: "הערות" },
    toItem: (r) => ({ name: r.data.name, country: r.data.country, city: r.data.city, website: r.data.website, description: r.data.notes ?? "", img: r.files?.[0] ?? "" }),
  },
  supermarket: {
    label: "הצעת סופרמרקט",
    target: "supermarkets",
    fields: { name: "שם הרשת", country: "מדינה", website: "אתר", notes: "הערות" },
    toItem: (r) => ({ name: r.data.name, country: r.data.country, website: r.data.website, description: r.data.notes ?? "", productKeyword: r.data.name, logo: r.files?.[0] ?? "" }),
  },
  product: {
    label: "בדיקת מוצר",
    target: "products",
    fields: { name: "שם המוצר", brand: "מותג", barcode: "ברקוד", country: "מדינה", category: "סוג", notes: "הערות" },
    toItem: (r) => ({
      name: r.data.name, brand: r.data.brand, country: r.data.country, category: r.data.category,
      barcodes: r.data.barcode ? [r.data.barcode] : [], notes: r.data.notes ? [r.data.notes] : [], image: r.files?.[0] ?? "",
    }),
  },
  question: {
    label: "שאלה לרב",
    target: "qa",
    fields: { question: "השאלה", topic: "נושא", publish: "מותר לפרסם במאגר" },
    toItem: (r) => ({ q: r.data.question, topic: r.data.topic, a: "", image: r.files?.[0] }),
  },
  message: {
    label: "פנייה מהאתר",
    fields: { topic: "נושא", message: "ההודעה" },
  },
  contact: {
    label: "פנייה למשגיח",
    fields: { restaurant: "העסק", mashgiach: "המשגיח", message: "ההודעה" },
  },
  report: {
    label: "דיווח על עסק",
    fields: { restaurant: "העסק", city: "עיר", country: "מדינה", topic: "נושא", visitDate: "תאריך הביקור", details: "פירוט" },
  },
};

export const STATUS_LABEL: Record<RequestStatus, string> = {
  new: "חדשה",
  approved: "אושרה ופורסמה",
  rejected: "נדחתה",
  handled: "טופלה",
};

/** Example requests so the screens can be tried before the forms are connected. Marked as examples in the UI. */
export const DEMO_REQUESTS: SiteRequest[] = [
  {
    id: "demo-1", kind: "hotel", status: "new", createdAt: "2026-12-14T09:12:00Z",
    data: { name: "דוגמה: מלון חוף", country: "יוון", city: "רודוס", kosherScope: "מטבח כשר", notes: "בקשה לדוגמה בלבד" },
    contact: { name: "פונה לדוגמה", phone: "050-0000000" },
  },
  {
    id: "demo-2", kind: "product", status: "new", createdAt: "2026-12-13T16:40:00Z",
    data: { name: "דוגמה: חלב קוקוס", brand: "מותג לדוגמה", barcode: "0000000000000", country: "תאילנד", notes: "בקשה לדוגמה בלבד" },
    contact: { name: "פונה לדוגמה", phone: "050-0000000" },
  },
  {
    id: "demo-3", kind: "question", status: "new", createdAt: "2026-12-12T11:05:00Z",
    data: { question: "דוגמה: האם מותר לאכול במסעדה שסגורה בשבת אבל אין בה משגיח?", topic: "כשרות בחו״ל" },
    contact: { name: "פונה לדוגמה", email: "example@example.com" },
  },
  {
    id: "demo-4", kind: "supermarket", status: "new", createdAt: "2026-12-11T08:00:00Z",
    data: { name: "דוגמה: רשת סופר", country: "קפריסין", notes: "בקשה לדוגמה בלבד" },
    contact: { name: "פונה לדוגמה" },
  },
];
