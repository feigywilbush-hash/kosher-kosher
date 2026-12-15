/**
 * Supermarket chains where products from the kosher list can be found.
 * Initial list: the chains named in the Thailand product list (Makro, Tops).
 */
export type SupermarketChain = {
  id: string;
  name: string;
  country: string;
  description: string;
  /** Keyword that appears in product notes (e.g. "סופר Makro"), used to count / filter products. */
  productKeyword: string;
  website?: string;
  /** Chain logo under public/images/supermarkets/ (e.g. "images/supermarkets/makro.png"). Without it the name is shown in a logo-sized box. */
  logo?: string;
};

export const SUPERMARKETS: SupermarketChain[] = [
  {
    id: "makro-th",
    logo: "images/supermarkets/makro.png",
    name: "Makro",
    country: "תאילנד",
    description: "ברשימת המוצרים מצוין שחלק מהמוצרים נמכרים ברשת, כמו מלאווח קפוא, חלב קוקוס ורוטב ברביקיו.",
    productKeyword: "Makro",
    website: "https://www.makro.co.th",
  },
  {
    id: "tops-th",
    logo: "images/supermarkets/tops.png",
    name: "Tops",
    country: "תאילנד",
    description: "ברשימת המוצרים מצוין שחלק מהמוצרים נמכרים ברשת, כמו חמאה ורוטב ברביקיו.",
    productKeyword: "Tops",
    website: "https://www.tops.co.th",
  },
];
