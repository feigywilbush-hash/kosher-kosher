/**
 * The site's own texts (page titles, intros, section headings) and the legal pages.
 * Each value here is the default; the admin's "עמודים" screen saves changes to the database
 * (collection "pages", one row per page), and live-content.ts swaps them in.
 *
 * In a title, a word between asterisks is shown in the accent colour: "מסעדות *כשרות*".
 */
import { TERMS, PRIVACY, ACCESSIBILITY } from "./legal";
import { t as tr } from "@/i18n";

export type PageFieldType = "title" | "text" | "textarea" | "image" | "longtext";
export type PageField = { key: string; label: string; type: PageFieldType; default: string; help?: string };
export type PageDef = { id: string; label: string; path: string; sections: { title: string; fields: PageField[] }[] };

const t = (key: string, label: string, d: string): PageField => ({ key, label, type: "title", default: d });
const p = (key: string, label: string, d: string): PageField => ({ key, label, type: "textarea", default: d });
const s = (key: string, label: string, d: string): PageField => ({ key, label, type: "text", default: d });
const img = (key: string, label: string, d: string): PageField => ({ key, label, type: "image", default: d });

const legal = (id: string, label: string, path: string, title: string, body: string): PageDef => ({
  id,
  label,
  path,
  sections: [
    {
      title: "תוכן העמוד",
      fields: [
        t("title", "כותרת", title),
        s("updated", "תאריך עדכון אחרון", "דצמבר 2026"),
        {
          key: "body",
          label: "התוכן",
          type: "longtext",
          default: body,
          help: "שורה שמתחילה ב-## היא כותרת משנה. שורה שמתחילה ב-- היא סעיף ברשימה. שורה ריקה מפרידה בין פסקאות.",
        },
      ],
    },
  ],
});

export const PAGES: PageDef[] = [
  {
    id: "home",
    label: "דף הבית",
    path: "/",
    sections: [
      {
        title: "פתיחה",
        fields: [
          t("heroTop", "כותרת עליונה", "כשר *כשר.*"),
          s("heroTitle", "כותרת ראשית", "הבית שלכם לכשרות בעולם, מבית ועד רבני אירופה"),
          p("heroText", "טקסט פתיחה", "מסעדות בהשגחה, מוצרים מאושרים ורב אחראי שזמין לכם, בארץ ובעשרות יעדים בעולם. בודקים לפני שיוצאים, אוכלים בראש שקט כשמגיעים."),
        ],
      },
      {
        title: "תמונות המנות בפתיחה",
        fields: [
          img("dishCY", "קפריסין", "images/dish-cy.jpg"),
          img("dishGR", "יוון", "images/dish-gr.jpg"),
          img("dishGB", "בריטניה", "images/dish-gb.jpg"),
          img("dishTH", "תאילנד", "images/dish-th.jpg"),
          img("dishHU", "הונגריה", "images/dish-hu.jpg"),
          img("dishUA", "אוקראינה", "images/dish-ua.jpg"),
          img("dishAE", "דובאי", "images/dish-dubai.jpg"),
        ],
      },
      {
        title: "אזורים בדף",
        fields: [
          t("worldTitle", "כשרות בעולם: כותרת", "כשרות *בעולם*"),
          p("worldText", "כשרות בעולם: טקסט", "נוסעים? בכל יעד בלוח יש מסעדות ומוסדות בהשגחה, ורב אחראי שאפשר לפנות אליו לפני הטיסה ובמהלכה."),
          t("scanTitle", "בדיקת מוצר: כותרת", "בדיקת מוצר בסריקת *ברקוד*"),
          p("scanText", "בדיקת מוצר: טקסט", "מקלידים או סורקים את הברקוד שעל האריזה, ומקבלים מיד את סטטוס הכשרות, סוג המוצר (בשרי, חלבי או פרווה) והגורם המשגיח."),
          s("restaurantsTitle", "מסעדות: כותרת", "מסעדות כשרות"),
          t("qaTitle", "שאלות ותשובות: כותרת", "שאלות *ותשובות*"),
        ],
      },
    ],
  },
  {
    id: "restaurants",
    label: "מסעדות",
    path: "/restaurants",
    sections: [
      {
        title: "ראש העמוד",
        fields: [
          t("title", "כותרת", "מסעדות *כשרות*"),
          p("intro", "טקסט פתיחה", "מסעדות בכשרות ועד רבני אירופה ובהמלצתו.\nסננו לפי יעד וסוג, ובדקו את פרטי ההשגחה לפני שמגיעים."),
        ],
      },
    ],
  },
  {
    id: "products",
    label: "מוצרים",
    path: "/products",
    sections: [
      {
        title: "ראש העמוד",
        fields: [
          t("title", "כותרת", "מוצרים *כשרים*"),
          p("intro", "טקסט פתיחה", "מאגר מוצרים מהסופרמרקט שנבדקו ואושרו ע״י הרבנים. המוצרים מאושרים בכשרות רגילה ולימות השנה בלבד (לא לפסח). מוצרי חלב מאושרים לאוכלי חלב נכרי."),
        ],
      },
    ],
  },
  {
    id: "world",
    label: "כשרות בעולם",
    path: "/world",
    sections: [
      {
        title: "ראש העמוד",
        fields: [t("title", "כותרת", "כשרות *בעולם*"), p("intro", "טקסט פתיחה", "לאן נוסעים? חפשו מדינה, עיר או מסעדה,\nותראו מה כשר שם לפני שאורזים.")],
      },
    ],
  },
  {
    id: "qa",
    label: "שאלות ותשובות",
    path: "/qa",
    sections: [
      {
        title: "ראש העמוד",
        fields: [
          t("title", "כותרת", "שאלות *ותשובות*"),
          p("intro", "טקסט פתיחה", "שאלות נפוצות בכשרות, עם תשובות מרבני ועד רבני אירופה. לא מצאתם תשובה?"),
          s("askLink", "טקסט הקישור לשאלה", "שאלו את הרב"),
        ],
      },
    ],
  },
  {
    id: "updates",
    label: "עדכוני כשרות",
    path: "/updates",
    sections: [
      {
        title: "ראש העמוד",
        fields: [
          t("title", "כותרת", "עדכוני *כשרות*"),
          p("intro", "טקסט פתיחה", "הודעות רשמיות של ועד רבני אירופה: הענקת כשרות, חידוש תעודות, השעיה או הסרה של כשרות והודעות אזהרה לציבור."),
        ],
      },
    ],
  },
  {
    id: "rabbis",
    label: "רבנים",
    path: "/rabbis",
    sections: [{ title: "ראש העמוד", fields: [t("title", "כותרת", "רבני *כשר כשר*"), s("intro", "שורת משנה", "ועד רבני אירופה שע״י תפארת ישראל")] }],
  },
  {
    id: "join",
    label: "הצטרפות להשגחה",
    path: "/join",
    sections: [
      {
        title: "ראש העמוד",
        fields: [
          t("title", "כותרת", "הצטרפות למערך *הכשרות*"),
          p("intro", "טקסט פתיחה", "בעלי מסעדה? ועד רבני אירופה מזמין אתכם להגיש בקשה להצטרפות למערך הכשרות או לבחינת המסעדה והכשרות הקיימת לצורך קבלת המלצה והופעה באתר.\n\nמלאו את פרטי המסעדה, וצוות הוועד יבחן את הבקשה, יבדוק את פרטי הכשרות ויצור עמכם קשר להמשך התהליך."),
        ],
      },
    ],
  },
  {
    id: "footer",
    label: "תחתית האתר (תרומה ויצירת קשר)",
    path: "/#contact",
    sections: [
      {
        title: "תרומה",
        fields: [
          s("donateTitle", "כותרת", "שותפים לכשרות של כולם."),
          p("donateText", "טקסט", "התרומה מממנת משגיחים בשטח, את מאגר המוצרים הפתוח ואת המענה לשאלות, לכל מי שצריך."),
        ],
      },
      {
        title: "יצירת קשר",
        fields: [t("contactTitle", "כותרת", "יצירת *קשר*"), p("contactText", "טקסט", "שאלה, בירור כשרות או הצטרפות להשגחה. נחזור אליכם.")],
      },
      {
        title: "פרטי התקשרות",
        fields: [
          s("phone", "טלפון", "02-000-0000"),
          s("whatsapp", "וואטסאפ", "050-000-0000"),
          s("email", "דוא״ל", "info@example.co.il"),
          s("address", "כתובת", "כתובת המשרד, ירושלים"),
          s("hours", "שעות פעילות", "א׳–ה׳ · 9:00–17:00"),
        ],
      },
    ],
  },
  legal("terms", "תקנון האתר", "/terms", "תקנון *האתר*", TERMS),
  legal("privacy", "מדיניות פרטיות", "/privacy", "מדיניות *פרטיות*", PRIVACY),
  legal("accessibility", "הצהרת נגישות", "/accessibility", "הצהרת *נגישות*", ACCESSIBILITY),
];

/** Saved changes from the admin, by page id. Filled by live-content.ts before the site renders. */
export const PAGE_OVERRIDES: Record<string, Record<string, unknown>> = {};

const DEFAULTS: Record<string, Record<string, string>> = Object.fromEntries(
  PAGES.map((pg) => [pg.id, Object.fromEntries(pg.sections.flatMap((sec) => sec.fields).map((f) => [f.key, f.default]))]),
);

/** The text for one field of a page: the admin's version if saved and not empty, otherwise the default. */
export function pageText(page: string, key: string): string {
  const v = PAGE_OVERRIDES[page]?.[key];
  return tr(typeof v === "string" && v.trim() ? v : (DEFAULTS[page]?.[key] ?? ""));
}

export const pageDefaults = (page: string) => DEFAULTS[page] ?? {};
