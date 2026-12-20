/**
 * "Frequently asked" for a country page, built from the site's own lists.
 * Each answer opens with the direct answer, the way people ask Google or ChatGPT ("how many kosher
 * restaurants are in Thailand?"). The same text is shown on the page and written into its
 * structured data (seo/prerender.ts), so search engines and AI assistants can quote it.
 */
type Rest = { city: string; authority?: string; status?: string };
type Named = { name: string; title?: string; countries?: string[] };

export type FaqItem = { q: string; a: string };

/** "א, ב וג": the last item takes "ו", with a hyphen before a Latin name ("Makro ו-Tops"). */
const joinHe = (xs: string[]) => {
  if (xs.length < 2) return xs.join("");
  const last = xs[xs.length - 1];
  return `${xs.slice(0, -1).join(", ")} ו${/^[A-Za-z0-9]/.test(last) ? "-" : ""}${last}`;
};

export function countryFaq(opts: {
  country: string;
  rests: Rest[];
  /** Restaurant towns in the destination's own spelling, most restaurants first. */
  cities: string[];
  products: number;
  chains: string[];
  rabbis: Named[];
}): FaqItem[] {
  const { country, rests, cities, products, chains, rabbis } = opts;
  const out: FaqItem[] = [];
  if (rests.length) {
    const vaad = rests.filter((r) => r.authority === "vaad").length;
    const rec = rests.length - vaad;
    out.push({
      q: `כמה מסעדות כשרות יש ב${country}?`,
      a:
        `באתר כשר כשר רשומות ${rests.length} מסעדות ועסקי מזון כשרים ב${country}` +
        (cities.length ? `, ${joinHe(cities.slice(0, 5).map((c) => `ב${c}`))}` : "") +
        `. ` +
        (vaad && rec ? `${vaad} מהן בפיקוח ועד רבני אירופה ו-${rec} בהמלצתו. ` : vaad ? `כולן בפיקוח ועד רבני אירופה. ` : `כולן בהמלצת ועד רבני אירופה. `) +
        `בכל מסעדה מופיעים סוג הכשרות, הרב האחראי ופרטי ההשגחה.`,
    });
  }
  if (products) {
    out.push({
      q: `איפה קונים מוצרים כשרים ב${country}?`,
      a:
        `${products} מוצרים מהסופרמרקט ב${country} נבדקו ואושרו ע״י רבני ועד רבני אירופה` +
        (chains.length ? `, והם נמכרים ברשתות ${joinHe(chains)}` : "") +
        `. אפשר לחפש מוצר לפי שם או לסרוק את הברקוד שלו בעמוד המוצרים.`,
    });
  }
  const responsible = rabbis.filter((r) => r.countries?.includes(country));
  if (responsible.length) {
    out.push({
      q: `מי הרב האחראי על הכשרות ב${country}?`,
      a: `${joinHe(responsible.map((r) => (r.title ? `${r.name} (${r.title})` : r.name)))}. אפשר לשלוח שאלה לרב דרך עמוד שאלות ותשובות.`,
    });
  }
  if (out.length) {
    out.push({
      q: `מה עושים אם מסעדה או מוצר ב${country} לא מופיעים ברשימה?`,
      a: `מסעדה שלא מופיעה ברשימה אינה בפיקוח ועד רבני אירופה או בהמלצתו. מוצר שלא מופיע אפשר לשלוח לבדיקה בעמוד המוצרים, ועל כל שאלה אחרת אפשר לשאול את הרב.`,
    });
  }
  return out;
}
