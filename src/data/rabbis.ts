/**
 * Rabbis and supervisors of Kosher Kosher.
 * Content taken from the old site (kosher-kosher.com/rabbis).
 * Photos are still served from the old site's media host; RabbiPhoto falls back to initials if one fails.
 */

const MEDIA = "https://media.base44.com/images/public/6a853f36d12db2c5835b134c/";
const photo = (file: string) => `${MEDIA}${file}/v1/fill/w_480,h_480,al_c,q_90,enc_jpg/photo.jpg`;

export type RabbiGroup = "rabbis" | "supervision";

export type Rabbi = {
  id: string;
  name: string;
  initials: string;
  title: string;
  group: RabbiGroup;
  /** Region or place of service, shown as tags. */
  regions?: string[];
  bio?: string;
  photo?: string;
};

export const GROUPS: { id: RabbiGroup | "all"; label: string }[] = [
  { id: "all", label: "כולם" },
  { id: "rabbis", label: "רבני הארגון" },
  { id: "supervision", label: "משגיחים ומפקחים" },
];

/** President of the council, shown on his own above the grid. */
export const PRESIDENT: Rabbi = {
  id: "cohen",
  name: "הרב ידידיה כהן שליט״א",
  initials: "י״כ",
  title: "הרב הראשי של קפריסין ויוון · נשיא ועד רבני אירופה",
  group: "rabbis",
  regions: ["קפריסין", "יוון"],
  bio: "הרב ידידיה כהן עומד בראש מערך הכשרות בקפריסין ויוון ומשמש כנשיא ועד רבני אירופה שע״י תפארת ישראל. אחראי על הפיקוח השוטף על העסקים, הדרכת המשגיחים ומתן מענה כשרותי לציבור המטייל והתושב בארץ ובעולם.",
  photo: photo("047713639_Screenshot_20260907_210624_WhatsAppBusiness.jpg"),
};

export const RABBIS: Rabbi[] = [
  {
    id: "bitton",
    name: "הרה״ג מאיר רפאל חי ביטון שליט״א",
    initials: "מ״ב",
    title: "ממייסדי הארגון",
    group: "rabbis",
    bio: "ממייסדי הארגון, בעל ידע רב בתחום הכשרות ובניהול מערכות כשרות בארץ ובעולם.",
    photo: photo("60db6626b_--WhatsApp_-2025-10-10--012038_31582265.jpg"),
  },
  {
    id: "weizman",
    name: "הרב אברהם ויצמן שליט״א",
    initials: "א״ו",
    title: "יו״ר איגוד רבנים בארץ ובעולם",
    group: "rabbis",
    bio: "כהן כיו״ר המועצה הדתית חיפה, מועצה אזורית גדר מוצקין וירוחם. בעל ידע רב בניהול מועצות דתיות ורבנויות. רב מוסמך ויו״ר איגוד רבנים בארץ ובעולם.",
    photo: photo("ef8b96caf_52.png"),
  },
  {
    id: "pinchasi",
    name: "הרב הגאון אליהו פנחסי שליט״א",
    initials: "א״פ",
    title: "מרבני ארגון איגוד רבנים",
    group: "rabbis",
    bio: "מחבר הספר ״כשרות למעשה״ ומרבני ארגון איגוד רבנים. מומחה כשרות עולמי ובעל ידע וניסיון רב בתחום הכשרות. מנהל מחלקת הכשרות של מבשרת ציון לשעבר.",
    photo: photo("5f2a84939_Screenshot_20260103_230825_Outlook1.jpg"),
  },
  {
    id: "levi",
    name: "הרב הגאון חיים לוי שליט״א",
    initials: "ח״ל",
    title: "מרבני הארגון",
    group: "rabbis",
    regions: ["אסיה", "אירופה"],
  },
  {
    id: "ben-shimon",
    name: "הרב יעקב בן שמעון",
    initials: "י״ב",
    title: "רב ומומחה בתחום הכשרות וההלכה",
    group: "rabbis",
    photo: photo("2b96a826d7af3e4067e5d02326ecbd31_IMG-20261119-WA0091.jpg"),
  },
  {
    id: "avitan",
    name: "הרב מימון אביטן שליט״א",
    initials: "מ״א",
    title: "מרבני הארגון",
    group: "rabbis",
    regions: ["כשרות חו״ל"],
  },
  {
    id: "malka",
    name: "הרב דוד מלכה שליט״א",
    initials: "ד״מ",
    title: "מפקח כשרות",
    group: "supervision",
    regions: ["חו״ל"],
  },
  {
    id: "chanukah",
    name: "הרב ירון חנוכה הי״ו",
    initials: "י״ח",
    title: "משגיח כשרות",
    group: "supervision",
    regions: ["מלון בראון, חלקידיקי, יוון"],
  },
];

export const RABBI_CONTACT = [
  { k: "וואטסאפ", v: "+357 94305152", href: "https://wa.me/35794305152", ltr: true },
  { k: "טלפון", v: "+357 94305152", href: "tel:+35794305152", ltr: true },
  { k: "דוא״ל", v: "infokosherkosher@gmail.com", href: "mailto:infokosherkosher@gmail.com", ltr: true },
  { k: "כתובת", v: "Apolonos 2, Paphos, Cyprus", ltr: true },
] as const;
