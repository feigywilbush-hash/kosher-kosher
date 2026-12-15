import { QA, type QaItem } from "@/data/qa";

/** Lower-case, drop niqqud, geresh/quotes and punctuation so "חו״ל", "חו\"ל" and "חול" all match. */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[֑-ׇ]/g, "")
    .replace(/['"׳״`’?!,.:;()\-–]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Words people type for the same thing. Each group is searched as one. */
const SYNONYMS: string[][] = [
  ["פרווה", "פרוה", "parve", "pareve"],
  ["בשרי", "בשר", "בשריים"],
  ["חלבי", "חלב", "חלביים", "dairy"],
  ["מהדרין", "בדץ", "בד ץ", "מהודר"],
  ["חול", "חוץ לארץ", "אירופה", "טיול", "נסיעה", "חופשה"],
  ["תעודה", "הכשר", "תעודת כשרות", "השגחה"],
  ["מסעדה", "מסעדות", "בית קפה", "מזנון"],
  ["ירקות", "ירק", "עלים", "חסה"],
  ["חרקים", "תולעים", "חרק"],
  ["כלים", "סיר", "סירים", "צלחות", "סכום"],
  ["טבילה", "טבילת כלים", "להטביל"],
  ["פסח", "חמץ", "קטניות"],
  ["ברקוד", "סריקה", "לסרוק"],
  ["משגיח", "משגיחים", "פיקוח"],
  ["וויסקי", "ויסקי", "whisky", "whiskey", "אלכוהול"],
  ["נוכרי", "נכרי", "עכום"],
  ["בישול יהודי", "בישול ישראל", "בישולי גויים", "בישולי עכום"],
  ["פלטה", "פלטת שבת", "חימום בשבת"],
  ["ספרדים", "ספרדי", "ספרד", "בית יוסף"],
  ["אשכנזים", "אשכנזי", "אשכנז", "רמא"],
];
const SYN = new Map<string, string[]>();
SYNONYMS.forEach((g) => g.map(norm).forEach((w) => SYN.set(w, g.map(norm))));

/** One-letter Hebrew prefixes (ו ה ב ל מ ש כ), so "במסעדה" also finds "מסעדה". */
const PREFIX = /^[והבלמשכ]{1,2}(?=[א-ת]{3,})/;
const variants = (w: string) => {
  const base = w.replace(PREFIX, "");
  return [...new Set([w, base, ...(SYN.get(w) ?? []), ...(SYN.get(base) ?? [])])];
};

type Indexed = { item: QaItem; q: string; a: string; k: string };
const INDEX: Indexed[] = QA.map((item) => ({ item, q: norm(item.q ?? ""), a: norm(item.a ?? ""), k: norm([item.topic, ...(item.keywords ?? [])].join(" ")) }));

/**
 * Every typed word (or one of its variants) must appear somewhere.
 * Score: a hit in the question counts most, then keywords/topic, then the answer.
 */
export function searchQa(raw: string): { item: QaItem; score: number }[] {
  const words = norm(raw).split(" ").filter((w) => w.length > 1);
  if (!words.length) return INDEX.map((x) => ({ item: x.item, score: 0 }));
  const out: { item: QaItem; score: number }[] = [];
  for (const x of INDEX) {
    let score = 0;
    let ok = true;
    for (const w of words) {
      const vs = variants(w);
      const s = Math.max(...vs.map((v) => (x.q.includes(v) ? 3 : x.k.includes(v) ? 2 : x.a.includes(v) ? 1 : 0)));
      if (!s) {
        ok = false;
        break;
      }
      score += s;
    }
    if (ok) out.push({ item: x.item, score });
  }
  return out;
}

/** The terms to highlight in the visible text for a query (typed words without their prefixes, plus synonyms). */
export function highlightTerms(raw: string) {
  return [...new Set(norm(raw).split(" ").filter((w) => w.length > 1).flatMap(variants))].filter((w) => w.length > 1).sort((a, b) => b.length - a.length);
}
