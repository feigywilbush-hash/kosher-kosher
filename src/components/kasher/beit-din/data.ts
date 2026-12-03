export const FEE = "350€";

export const DAYANIM = [
  { name: "הרב ידידיה כהן שליט״א", role: "אב בית הדין", sub: "רבה הראשי של קפריסין ויוון", initials: "י״כ", head: true },
  { name: "הרב שמעון לוי שליט״א", role: "דיין", initials: "ש״ל" },
  { name: "הרב חיים לוי שליט״א", role: "דיין", initials: "ח״ל" },
] as const;

export const STEPS = [
  { n: "01", t: "מילוי טופס תביעה", d: "פרטי הצדדים, עילת התביעה, הסכום ותיאור מפורט, עם המסמכים הרלוונטיים." },
  { n: "02", t: "בדיקת רבני בית הדין", d: "הרבנים בודקים את התביעה והמסמכים, ומאשרים או מבקשים השלמות." },
  { n: "03", t: "תשלום אגרה", d: `רק אחרי אישור סופי: אגרת בית הדין (${FEE}) בכרטיס אשראי מאובטח.` },
  { n: "04", t: "כתב תביעה רשמי", d: "לאחר התשלום, כתב התביעה הרשמי זמין להורדה כקובץ PDF." },
];

export const AREAS = ["דיני ממונות", "בוררות", "פשרה"];

export const CLAIM_GROUNDS = ["חוב או הלוואה", "שכירות ודירות", "עסקה, מקח וממכר", "שותפות", "שכר עבודה", "נזיקין", "אחר"];

export const CONTACT = [
  { k: "דוא״ל", v: "beitdin@kosherkosher.com", href: "mailto:beitdin@kosherkosher.com", ltr: true },
  { k: "טלפון", v: "+357 94305152", href: "tel:+35794305152", ltr: true },
  { k: "כתובת", v: "Apolonos 2, Paphos, Cyprus", ltr: true },
];
