/**
 * Rabbis and supervisors of Kosher Kosher.
 * Content taken from the old site (kosher-kosher.com/rabbis).
 * Photos live in public/images/rabbis; RabbiPhoto falls back to initials if one fails.
 */
import { asset } from "@/components/kasher/data";

const photo = (id: string) => asset(`images/rabbis/${id}.jpg`);

/**
 * A certification on the rabbi's page. A plain string is just a line of text.
 * image: a scan or photo of the certificate, under public/images/rabbis/certs/ (use asset("images/rabbis/certs/x.jpg")) or a full URL.
 * video: a YouTube link, or an .mp4 under public/videos/ (asset("videos/x.mp4")).
 * pdf: a PDF of the certificate under public/docs/ (asset("docs/x.pdf")). Add image too for a nicer thumbnail.
 */
export type Certification = string | { title: string; note?: string; image?: string; video?: string; pdf?: string };

export type RabbiGroup = "rabbis" | "supervision";

export type Rabbi = {
  id: string;
  name: string;
  initials: string;
  title: string;
  group: RabbiGroup;
  /** Region or place of service, shown as tags. */
  regions?: string[];
  /** Personal page: areas this rabbi is responsible for. */
  responsibilities?: string[];
  /** Personal page: countries of activity. Names that match a destination link to its country page. */
  countries?: string[];
  /** Personal page: only certifications the council approved for publication. */
  certifications?: Certification[];
  bio?: string;
  photo?: string;
  /** Face centre in the photo (0-1) and zoom, so the portrait sits centred in the round frame. */
  face?: { x: number; y: number; zoom: number };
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
  countries: ["קפריסין", "יוון"],
  responsibilities: ["הפיקוח השוטף על העסקים בהשגחה", "הדרכת המשגיחים", "מענה כשרותי לציבור המטייל והתושב"],
  bio: "הרב ידידיה כהן עומד בראש מערך הכשרות בקפריסין ויוון ומשמש כנשיא ועד רבני אירופה שע״י תפארת ישראל. אחראי על הפיקוח השוטף על העסקים, הדרכת המשגיחים ומתן מענה כשרותי לציבור המטייל והתושב בארץ ובעולם.",
  photo: photo("cohen"),
};

export const RABBIS: Rabbi[] = [
  {
    id: "bitton",
    name: "הרה״ג מאיר רפאל חי ביטון שליט״א",
    initials: "מ״ב",
    title: "ממייסדי הארגון",
    group: "rabbis",
    bio: "ממייסדי הארגון, בעל ידע רב בתחום הכשרות ובניהול מערכות כשרות בארץ ובעולם.",
    photo: photo("bitton"),
    face: { x: 0.43, y: 0.3, zoom: 1.7 },
  },
  {
    id: "weizman",
    name: "הרב אברהם ויצמן שליט״א",
    initials: "א״ו",
    title: "יו״ר איגוד רבנים בארץ ובעולם",
    group: "rabbis",
    bio: "כהן כיו״ר המועצה הדתית חיפה, מועצה אזורית גדר מוצקין וירוחם. בעל ידע רב בניהול מועצות דתיות ורבנויות. רב מוסמך ויו״ר איגוד רבנים בארץ ובעולם.",
    photo: photo("weizman"),
    face: { x: 0.5, y: 0.5, zoom: 1.05 },
  },
  {
    id: "pinchasi",
    name: "הרב הגאון אליהו פנחסי שליט״א",
    initials: "א״פ",
    title: "מרבני ארגון איגוד רבנים",
    group: "rabbis",
    bio: "מחבר הספר ״כשרות למעשה״ ומרבני ארגון איגוד רבנים. מומחה כשרות עולמי ובעל ידע וניסיון רב בתחום הכשרות. מנהל מחלקת הכשרות של מבשרת ציון לשעבר.",
    photo: photo("pinchasi"),
    face: { x: 0.45, y: 0.44, zoom: 1.15 },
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
    photo: photo("ben-shimon"),
    face: { x: 0.66, y: 0.23, zoom: 2.2 },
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
    responsibilities: ["פיקוח כשרות"],
  },
  {
    id: "chanukah",
    name: "הרב ירון חנוכה הי״ו",
    initials: "י״ח",
    title: "משגיח כשרות",
    group: "supervision",
    regions: ["מלון בראון, חלקידיקי, יוון"],
    countries: ["יוון"],
    responsibilities: ["השגחת כשרות במלון בראון, חלקידיקי"],
  },
];

export const ALL_RABBIS: Rabbi[] = [PRESIDENT, ...RABBIS];
export const findRabbi = (id = "") => ALL_RABBIS.find((r) => r.id === id);
export const rabbiPath = (r: Rabbi) => `/rabbis/${r.id}`;

export const RABBI_CONTACT = [
  { k: "וואטסאפ", v: "+357 94305152", href: "https://wa.me/35794305152", ltr: true },
  { k: "טלפון", v: "+357 94305152", href: "tel:+35794305152", ltr: true },
  { k: "דוא״ל", v: "infokosherkosher@gmail.com", href: "mailto:infokosherkosher@gmail.com", ltr: true },
  { k: "כתובת", v: "Apolonos 2, Paphos, Cyprus", ltr: true },
] as const;
