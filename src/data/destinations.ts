/**
 * Destinations on the "כשרות בעולם" page.
 * Listing counts come from the restaurants and products data, so a new restaurant shows up here by itself.
 * aliases: every spelling people type for the place (Hebrew, English, common misspellings). Search matches them all.
 */
export type Region = "אירופה" | "אסיה" | "המזרח התיכון";

/** at: [lat, lon] of the town centre, used to list supermarket branches near it. */
export type City = { name: string; aliases: string[]; at?: [number, number] };

export type Destination = {
  code: string;
  name: string;
  en: string;
  region: Region;
  aliases: string[];
  cities: City[];
  /** One line for the card. */
  blurb: string;
  /** Photo under public/, or empty for the dotted-map card. */
  img: string;
  /** Pin on world-dots.svg, in % of the 1800×690 map. */
  pos: [number, number];
  /** The WhatsApp group for kashrut updates in this country, shown on its page. */
  group?: { name: string; url: string };
};

const GROUP_EAST = { name: "כשר כשר בתאילנד והמזרח", url: "https://chat.whatsapp.com/LveZpjdeXnyE83m0vQolRA" };
const GROUP_CY_GR = { name: "כשר כשר בקפריסין ויוון", url: "https://chat.whatsapp.com/JfDc7lu92seFw9wGmZRZ8Z" };

export const REGIONS: Region[] = ["אירופה", "אסיה", "המזרח התיכון"];

export const DESTINATIONS: Destination[] = [
  {
    code: "CY",
    name: "קפריסין",
    en: "Cyprus",
    region: "אירופה",
    aliases: ["קפריסין", "cyprus", "kibris", "קפרסין"],
    cities: [
      { name: "פאפוס", aliases: ["paphos", "pafos", "פאפוס"] },
      { name: "לימסול", aliases: ["limassol", "lemesos", "למסול", "לימסול"] },
      { name: "לרנקה", aliases: ["larnaca", "larnaka", "לרנקה", "לרנאקה"] },
      { name: "איה נאפה", aliases: ["ayia napa", "agia napa", "איה נאפה", "אייה נאפה", "איא נאפה"] },
      { name: "ניקוסיה", aliases: ["nicosia", "ניקוסיה"] },
    ],
    blurb: "מלונות ומסעדות בפיקוח, בעיקר בפאפוס ולימסול.",
    img: "images/place-cy.jpg",
    pos: [59.28, 32.54],
    group: GROUP_CY_GR,
  },
  {
    code: "GR",
    name: "יוון",
    en: "Greece",
    region: "אירופה",
    aliases: ["יוון", "greece", "hellas", "יון"],
    cities: [
      { name: "אתונה", aliases: ["athens", "athina", "אתונה", "אטונה"] },
      { name: "כרתים", aliases: ["crete", "kriti", "כרתים", "כרטים", "הרקליון", "heraklion", "חאניה", "chania"] },
      { name: "סלוניקי", aliases: ["thessaloniki", "salonica", "סלוניקי", "סלוניקה"] },
      { name: "רודוס", aliases: ["rhodes", "rodos", "רודוס"] },
      { name: "חלקידיקי", aliases: ["halkidiki", "chalkidiki", "חלקידיקי", "חלקידיקה", "חלקידה"] },
    ],
    blurb: "מסעדות באתונה ובכרתים, ומוצרים כשרים בסופרים.",
    img: "images/place-gr.jpg",
    pos: [56.58, 30.43],
    group: GROUP_CY_GR,
  },
  {
    code: "TH",
    name: "תאילנד",
    en: "Thailand",
    region: "אסיה",
    aliases: ["תאילנד", "thailand", "תיילנד", "טאילנד", "תאלנד"],
    cities: [
      { name: "קוסמוי", aliases: ["koh samui", "ko samui", "samui", "קוסמוי", "קו סמוי", "קוסאמוי", "קו סאמוי", "סמוי"], at: [9.512, 100.013] },
      { name: "קראבי", aliases: ["krabi", "קראבי", "קרבי", "אאו ננג", "ao nang"], at: [8.05, 98.91] },
      { name: "פוקט", aliases: ["phuket", "פוקט", "פוקאט"], at: [7.88, 98.39] },
      { name: "בנגקוק", aliases: ["bangkok", "בנגקוק", "בנקוק", "ח'אוסן", "khao san"], at: [13.756, 100.502] },
      { name: "קופנגן", aliases: ["koh phangan", "ko phangan", "phangan", "קופנגן", "קו פנגן", "פנגן"], at: [9.73, 100.03] },
      { name: "צ׳אנג מאי", aliases: ["chiang mai", "צאנג מאי", "צ'אנג מאי", "צ׳יאנג מאי"], at: [18.79, 98.98] },
    ],
    blurb: "היעד עם הכי הרבה מקומות בפיקוח, ורשימת מוצרים מאושרים לסופר.",
    img: "images/place-th.jpg",
    pos: [77.92, 48.04],
    group: GROUP_EAST,
  },
  {
    code: "HU",
    name: "הונגריה",
    en: "Hungary",
    region: "אירופה",
    aliases: ["הונגריה", "hungary", "magyar", "אונגרן"],
    cities: [{ name: "בודפשט", aliases: ["budapest", "בודפשט", "בודאפשט"] }],
    blurb: "מסעדה בפיקוח בלב בודפשט.",
    img: "images/place-hu.jpg",
    pos: [55.28, 23.55],
  },
  {
    code: "GB",
    name: "בריטניה",
    en: "United Kingdom",
    region: "אירופה",
    aliases: ["בריטניה", "אנגליה", "england", "uk", "united kingdom", "britain", "great britain", "אנגלייה"],
    cities: [
      { name: "לונדון", aliases: ["london", "לונדון", "סטמפורד היל", "stamford hill", "גולדרס גרין", "golders green"] },
      { name: "מנצ׳סטר", aliases: ["manchester", "מנצסטר", "מנצ'סטר", "מנשסטר"] },
    ],
    blurb: "המדריך בהכנה. אפשר לשאול את הרב לפני הנסיעה.",
    img: "images/place-gb.jpg",
    pos: [49.58, 19.57],
  },
  {
    code: "UA",
    name: "אוקראינה",
    en: "Ukraine",
    region: "אירופה",
    aliases: ["אוקראינה", "ukraine", "אוקרינה", "אוקראינא"],
    cities: [
      { name: "אומן", aliases: ["uman", "אומן", "אומאן"] },
      { name: "קייב", aliases: ["kyiv", "kiev", "קייב", "קיוב"] },
      { name: "אודסה", aliases: ["odessa", "odesa", "אודסה", "אדעס"] },
    ],
    blurb: "המדריך בהכנה. אפשר לשאול את הרב לפני הנסיעה.",
    img: "images/place-ua.jpg",
    pos: [58.47, 21.45],
  },
  {
    code: "AE",
    name: "דובאי",
    en: "Dubai, UAE",
    region: "המזרח התיכון",
    aliases: ["דובאי", "dubai", "איחוד האמירויות", "האמירויות", "אמירויות", "uae", "emirates", "דובי"],
    cities: [
      { name: "דובאי", aliases: ["dubai", "דובאי", "מרינה", "marina", "ג'ומיירה", "jumeirah", "דאון טאון", "downtown"] },
      { name: "אבו דאבי", aliases: ["abu dhabi", "אבו דאבי", "אבו דהבי"] },
    ],
    blurb: "המדריך בהכנה. אפשר לשאול את הרב לפני הנסיעה.",
    img: "images/place-ae.jpg",
    pos: [65.4, 39.6],
  },
];
