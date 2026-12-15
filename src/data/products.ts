/**
 * Kosher products database.
 * Initial list: products approved for Thailand (source: the "כשר באירופה והמזרח" magazine, Kislev 5787).
 * To add a product: copy an entry, give it a unique id, and drop its photo into public/images/products/.
 * barcodes: digits only (EAN/UPC), one per pack size; [] when unknown. Search and the camera scanner match them.
 */
export type KosherType = "חלבי" | "פרווה" | "בשרי";
export type ProductLevel = "כשר" | "מהדרין";

/** Short name of the council, shown next to the kashrut level. */
export const COUNCIL = "VRU";
export const productLevel = (p: Product): ProductLevel => p.level ?? "כשר";
export const levelLabel = (p: Product) => (productLevel(p) === "מהדרין" ? `כשר למהדרין ${COUNCIL}` : `כשר ${COUNCIL}`);
/** The kashrut on the pack (e.g. OU) or, without one, who approved it. */
export const productAuthority = (p: Product) =>
  p.certification ? { label: "נותן הכשרות", value: p.certification } : { label: "נותן האישור", value: p.approvedBy || "ועד רבני אירופה" };

export type Product = {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  country: string;
  kosherType: KosherType;
  /** Certification symbol printed on the pack (e.g. OU), when the approval relies on one. */
  certification: string;
  /** Kashrut level. Empty means "כשר". */
  level?: ProductLevel;
  /** Who approved the product for the list, when it has no symbol on the pack. Empty means the council (VRU). */
  approvedBy?: string;
  /** Kosher for Passover. Empty means not for Passover. */
  passover?: boolean;
  /** Supermarket chains that sell it (names as in supermarkets.ts). Empty: taken from the notes, if they name a chain. */
  stores?: string[];
  barcodes: string[];
  notes: string[];
  image: string;
};

export const PRODUCT_CATEGORIES = ["שמנים ורטבים", "אפייה ובישול", "שימורים", "תבלינים", "דגני בוקר", "חטיפים ומתוקים", "פירות יבשים ואגוזים", "משקאות", "מוצרי חלב", "קפואים"] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

/** Shown once above the grid instead of on every card. */
export const GENERAL_NOTE: Record<string, string> = {
  "תאילנד": "המוצרים מאושרים בכשרות רגילה ולימות השנה בלבד (לא לפסח). מוצרי חלב מאושרים לאוכלי חלב נכרי.",
};

export const PRODUCTS: Product[] = [
  {
    "id": "olive-pomace-oil",
    "name": "שמן זית",
    "brand": "Abroso",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "OU",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/olive-pomace-oil.webp"
  },
  {
    "id": "soybean-oil",
    "name": "שמן סויה",
    "brand": "",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "OU",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/soybean-oil.webp"
  },
  {
    "id": "bertolli-olive-oil",
    "name": "שמן זית קלאסיקו",
    "brand": "Bertolli",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/bertolli-olive-oil.webp"
  },
  {
    "id": "trix-cereal",
    "name": "טריקס דגני בוקר לילדים",
    "brand": "Nestlé",
    "category": "דגני בוקר",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/trix-cereal.webp"
  },
  {
    "id": "kraft-mayo",
    "name": "ממרח מיונז",
    "brand": "Kraft",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/kraft-mayo.webp"
  },
  {
    "id": "kraft-bbq",
    "name": "רוטב ברביקיו",
    "brand": "Kraft",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "K",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/kraft-bbq.webp"
  },
  {
    "id": "white-flour",
    "name": "קמח לבן",
    "brand": "",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/white-flour.webp"
  },
  {
    "id": "walnuts",
    "name": "אגוזי מלך",
    "brand": "Heritage",
    "category": "פירות יבשים ואגוזים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/walnuts.webp"
  },
  {
    "id": "potato-starch",
    "name": "עמילן תפוחי אדמה",
    "brand": "",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/potato-starch.webp"
  },
  {
    "id": "corn-flakes",
    "name": "קורנפלקס",
    "brand": "Kellogg's",
    "category": "דגני בוקר",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/corn-flakes.webp"
  },
  {
    "id": "hersheys-cookies-cream",
    "name": "שוקולד הרשי'ס",
    "brand": "Hershey's",
    "category": "חטיפים ומתוקים",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "אבקת חלב נכרי"
    ],
    "image": "images/products/hersheys-cookies-cream.webp"
  },
  {
    "id": "kikkoman-soy-sauce",
    "name": "רוטב סויה",
    "brand": "Kikkoman",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/kikkoman-soy-sauce.webp"
  },
  {
    "id": "bruggeman-yeast",
    "name": "שמרים",
    "brand": "Bruggeman",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/bruggeman-yeast.webp"
  },
  {
    "id": "aroy-d-coconut-milk",
    "name": "חלב קוקוס",
    "brand": "Aroy-D",
    "category": "שימורים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/aroy-d-coconut-milk.webp"
  },
  {
    "id": "chinese-tea",
    "name": "תה סיני",
    "brand": "Chatramue",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/chinese-tea.webp"
  },
  {
    "id": "arkan-tahini",
    "name": "טחינה",
    "brand": "Arkan",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/arkan-tahini.webp"
  },
  {
    "id": "fanta-orange",
    "name": "פאנטה תפוזים",
    "brand": "Fanta",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/fanta-orange.webp"
  },
  {
    "id": "lipton-peach",
    "name": "ליפטון אפרסק",
    "brand": "Lipton",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/lipton-peach.webp"
  },
  {
    "id": "lipton-lemon",
    "name": "ליפטון לימון",
    "brand": "Lipton",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/lipton-lemon.webp"
  },
  {
    "id": "wheat-flour",
    "name": "קמח לבן",
    "brand": "Swallow",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/wheat-flour.webp"
  },
  {
    "id": "fermipan-yeast",
    "name": "שמרים",
    "brand": "Fermipan",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/fermipan-yeast.webp"
  },
  {
    "id": "aro-coconut-milk",
    "name": "חלב קוקוס",
    "brand": "aro",
    "category": "שימורים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/aro-coconut-milk.webp"
  },
  {
    "id": "schweppes-blueberry-lemon",
    "name": "סודה לימון אוכמניות",
    "brand": "Schweppes",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/schweppes-blueberry-lemon.webp"
  },
  {
    "id": "schweppes-grapefruit-raspberry",
    "name": "סודה אשכולית אדומה ופטל",
    "brand": "Schweppes",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/schweppes-grapefruit-raspberry.webp"
  },
  {
    "id": "fanta-strawberry",
    "name": "פאנטה תות",
    "brand": "Fanta",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/fanta-strawberry.webp"
  },
  {
    "id": "fanta-pineapple",
    "name": "פאנטה אננס",
    "brand": "Fanta",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/fanta-pineapple.webp"
  },
  {
    "id": "schweppes-lime",
    "name": "סודה לימון",
    "brand": "Schweppes",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/schweppes-lime.webp"
  },
  {
    "id": "dry-yeast",
    "name": "שמרים יבשים",
    "brand": "",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "לא לפסח"
    ],
    "image": "images/products/dry-yeast.webp"
  },
  {
    "id": "mccormick-vanilla",
    "name": "תמצית וניל",
    "brand": "McCormick",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "לא לפסח"
    ],
    "image": "images/products/mccormick-vanilla.webp"
  },
  {
    "id": "mccormick-spices",
    "name": "תבלינים",
    "brand": "McCormick",
    "category": "תבלינים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "לא לפסח",
      "ללא אבקת מרק עוף"
    ],
    "image": "images/products/mccormick-spices.webp"
  },
  {
    "id": "lays-classic",
    "name": "תפוצ'יפס טבעי",
    "brand": "Lay's",
    "category": "חטיפים ומתוקים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/lays-classic.webp"
  },
  {
    "id": "vegan-nougat-spread",
    "name": "ממרח שוקולד טבעוני",
    "brand": "",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/vegan-nougat-spread.webp"
  },
  {
    "id": "coconut-sugar-liquid",
    "name": "סוכר קוקוס נוזלי",
    "brand": "Red Rose",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/coconut-sugar-liquid.webp"
  },
  {
    "id": "paprika",
    "name": "פפריקה",
    "brand": "",
    "category": "תבלינים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/paprika.webp"
  },
  {
    "id": "salad-oil",
    "name": "שמן לסלט",
    "brand": "",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/salad-oil.webp"
  },
  {
    "id": "de-cecco-pasta",
    "name": "פסטה",
    "brand": "De Cecco",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "לא לפסח"
    ],
    "image": "images/products/de-cecco-pasta.webp"
  },
  {
    "id": "nescafe",
    "name": "נס קפה",
    "brand": "Nescafé",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/nescafe.webp"
  },
  {
    "id": "mms",
    "name": "שוקולד M&M's",
    "brand": "M&M's",
    "category": "חטיפים ומתוקים",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "אבקת חלב נכרי"
    ],
    "image": "images/products/mms.webp"
  },
  {
    "id": "belgian-chocolate-cookies",
    "name": "עוגיות שוקולד",
    "brand": "",
    "category": "חטיפים ומתוקים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "OU",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/belgian-chocolate-cookies.webp"
  },
  {
    "id": "sausalito-cookies",
    "name": "עוגיות שוקולד צ'יפס",
    "brand": "Pepperidge Farm",
    "category": "חטיפים ומתוקים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "OU",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/sausalito-cookies.webp"
  },
  {
    "id": "salt",
    "name": "מלח",
    "brand": "Prung Thip",
    "category": "תבלינים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/salt.webp"
  },
  {
    "id": "white-sugar",
    "name": "סוכר לבן",
    "brand": "Mitr Phol",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/white-sugar.webp"
  },
  {
    "id": "frenchs-mustard",
    "name": "חרדל",
    "brand": "French's",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/frenchs-mustard.webp"
  },
  {
    "id": "pad-thai-noodles",
    "name": "אטריות פאד תאי",
    "brand": "",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/pad-thai-noodles.webp"
  },
  {
    "id": "heinz-apple-vinegar",
    "name": "חומץ תפוחים",
    "brand": "Heinz",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/heinz-apple-vinegar.webp"
  },
  {
    "id": "chin-su-chili-garlic",
    "name": "רוטב חריף עם שום",
    "brand": "Chin-Su",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/chin-su-chili-garlic.webp"
  },
  {
    "id": "prego-tomato-basil",
    "name": "רסק עגבניות עם שום ובזיליקום",
    "brand": "Prego",
    "category": "שימורים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/prego-tomato-basil.webp"
  },
  {
    "id": "prunes",
    "name": "שזיפים מיובשים",
    "brand": "Nature's Sensation",
    "category": "פירות יבשים ואגוזים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/prunes.webp"
  },
  {
    "id": "chili-paste",
    "name": "צ'ילי (גוצ'וג'אנג)",
    "brand": "Chung Jung One",
    "category": "תבלינים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/chili-paste.webp"
  },
  {
    "id": "bulls-eye-bbq",
    "name": "רוטב ברביקיו",
    "brand": "Bull's-Eye",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "Makro ו-Tops"
    ],
    "image": "images/products/bulls-eye-bbq.webp"
  },
  {
    "id": "sw-chickpeas",
    "name": "חומוס גרגירים",
    "brand": "S&W",
    "category": "שימורים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/sw-chickpeas.webp"
  },
  {
    "id": "crushed-tomatoes",
    "name": "עגבניות מרוסקות",
    "brand": "",
    "category": "שימורים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/crushed-tomatoes.webp"
  },
  {
    "id": "heinz-bbq",
    "name": "רוטב ברביקיו טקסס",
    "brand": "Heinz",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/heinz-bbq.webp"
  },
  {
    "id": "frenchs-dijon",
    "name": "חרדל דיז'ון",
    "brand": "French's",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/frenchs-dijon.webp"
  },
  {
    "id": "rice-krispies",
    "name": "פצפוצי אורז",
    "brand": "Kellogg's",
    "category": "דגני בוקר",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/rice-krispies.webp"
  },
  {
    "id": "werthers",
    "name": "סוכריות ריבת חלב",
    "brand": "Werther's Original",
    "category": "חטיפים ומתוקים",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "חלב נכרי"
    ],
    "image": "images/products/werthers.webp"
  },
  {
    "id": "rose-water",
    "name": "מי ורדים",
    "brand": "Misso",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/rose-water.webp"
  },
  {
    "id": "vanilla-syrup",
    "name": "סירופ וניל",
    "brand": "LongBeach",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/vanilla-syrup.webp"
  },
  {
    "id": "ouzo",
    "name": "עראק אוזו",
    "brand": "Jivaeri",
    "category": "משקאות",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/ouzo.webp"
  },
  {
    "id": "brown-sugar",
    "name": "סוכר חום",
    "brand": "Mitr Phol",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/brown-sugar.webp"
  },
  {
    "id": "skippy",
    "name": "חמאת בוטנים",
    "brand": "Skippy",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/skippy.webp"
  },
  {
    "id": "aro-honey",
    "name": "דבש 100% טהור",
    "brand": "aro",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/aro-honey.webp"
  },
  {
    "id": "7days-croissant",
    "name": "רוגעלך / קרואסון",
    "brand": "7 Days",
    "category": "חטיפים ומתוקים",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "אבקת חלב נכרי"
    ],
    "image": "images/products/7days-croissant.webp"
  },
  {
    "id": "coconut-milk-makro",
    "name": "חלב קוקוס",
    "brand": "",
    "category": "שימורים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "סופר Makro"
    ],
    "image": "images/products/coconut-milk-makro.webp"
  },
  {
    "id": "oregano",
    "name": "אורגנו",
    "brand": "",
    "category": "תבלינים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/oregano.webp"
  },
  {
    "id": "vinegar",
    "name": "חומץ",
    "brand": "",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/vinegar.webp"
  },
  {
    "id": "mutti-polpa",
    "name": "עגבניות מרוסקות",
    "brand": "Mutti",
    "category": "שימורים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/mutti-polpa.webp"
  },
  {
    "id": "lotus-spread",
    "name": "ממרח לוטוס",
    "brand": "Lotus Biscoff",
    "category": "שמנים ורטבים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/lotus-spread.webp"
  },
  {
    "id": "dark-chocolate",
    "name": "שוקולד מריר",
    "brand": "",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/dark-chocolate.webp"
  },
  {
    "id": "tortilla-chips",
    "name": "חטיף טורטיה",
    "brand": "",
    "category": "חטיפים ומתוקים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/tortilla-chips.webp"
  },
  {
    "id": "snickers-mars-twix",
    "name": "סניקרס / מארס / טוויקס",
    "brand": "Mars",
    "category": "חטיפים ומתוקים",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד",
      "חלב נכרי"
    ],
    "image": "images/products/snickers-mars-twix.webp"
  },
  {
    "id": "sunflower-seeds",
    "name": "גרעיני חמנייה",
    "brand": "Jangko",
    "category": "פירות יבשים ואגוזים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "לימות השנה בלבד"
    ],
    "image": "images/products/sunflower-seeds.webp"
  },
  {
    "id": "kraft-mozzarella",
    "name": "גבינת מוצרלה",
    "brand": "Kraft",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חלב נכרי"
    ],
    "image": "images/products/kraft-mozzarella.webp"
  },
  {
    "id": "cottage-cheese",
    "name": "קוטג'",
    "brand": "Alli",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חלב נכרי"
    ],
    "image": "images/products/cottage-cheese.webp"
  },
  {
    "id": "sour-cream",
    "name": "שמנת חמוצה",
    "brand": "Alli",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חלב נכרי"
    ],
    "image": "images/products/sour-cream.webp"
  },
  {
    "id": "feta",
    "name": "גבינת פטה",
    "brand": "",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חלב נכרי"
    ],
    "image": "images/products/feta.webp"
  },
  {
    "id": "yolida-yogurt",
    "name": "יוגורט",
    "brand": "Yolida",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חלב נכרי"
    ],
    "image": "images/products/yolida-yogurt.webp"
  },
  {
    "id": "imperial-butter",
    "name": "חמאה",
    "brand": "Imperial",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חמאת נכרי"
    ],
    "image": "images/products/imperial-butter.webp"
  },
  {
    "id": "ben-jerrys",
    "name": "גלידות בן אנד ג'ריס",
    "brand": "Ben & Jerry's",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חלב נכרי"
    ],
    "image": "images/products/ben-jerrys.webp"
  },
  {
    "id": "meiji-milk",
    "name": "חלב",
    "brand": "Meiji",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חלב נכרי"
    ],
    "image": "images/products/meiji-milk.webp"
  },
  {
    "id": "westgold-butter",
    "name": "חמאה",
    "brand": "Westgold",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חמאת נכרי",
      "סופר Tops"
    ],
    "image": "images/products/westgold-butter.webp"
  },
  {
    "id": "strawberry-extract",
    "name": "תמצית תותים",
    "brand": "McCormick",
    "category": "אפייה ובישול",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "OU",
    "barcodes": [],
    "notes": [],
    "image": "images/products/strawberry-extract.webp"
  },
  {
    "id": "cream-cheese",
    "name": "גבינת שמנת",
    "brand": "",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חמאת נכרי"
    ],
    "image": "images/products/cream-cheese.webp"
  },
  {
    "id": "allowrie-butter",
    "name": "חמאה מאוסטרליה",
    "brand": "Allowrie",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חמאת נכרי"
    ],
    "image": "images/products/allowrie-butter.webp"
  },
  {
    "id": "california-milk",
    "name": "חלב",
    "brand": "California Sunshine",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "OU",
    "barcodes": [],
    "notes": [],
    "image": "images/products/california-milk.webp"
  },
  {
    "id": "oreo-ice-cream",
    "name": "גלידת אוראו",
    "brand": "Oreo",
    "category": "מוצרי חלב",
    "country": "תאילנד",
    "kosherType": "חלבי",
    "certification": "",
    "barcodes": [],
    "notes": [
      "חלב נכרי"
    ],
    "image": "images/products/oreo-ice-cream.webp"
  },
  {
    "id": "aro-malawach",
    "name": "מלאווח",
    "brand": "aro",
    "category": "קפואים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [
      "כשרות רגילה",
      "סופר Makro"
    ],
    "image": "images/products/aro-malawach.webp"
  },
  {
    "id": "kunafa-dough",
    "name": "שערות קדאיף",
    "brand": "Sweets Spot",
    "category": "קפואים",
    "country": "תאילנד",
    "kosherType": "פרווה",
    "certification": "",
    "barcodes": [],
    "notes": [],
    "image": "images/products/kunafa-dough.webp"
  }
];
