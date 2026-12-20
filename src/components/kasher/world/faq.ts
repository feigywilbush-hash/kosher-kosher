/**
 * "Frequently asked" for a country page, built from the site's own lists.
 * Each answer opens with the direct answer, the way people ask Google or ChatGPT ("how many kosher
 * restaurants are in Thailand?"). The same text is shown on the page and written into its
 * structured data (seo/prerender.ts), so search engines and AI assistants can quote it.
 */
type Rest = { city: string; authority?: string; status?: string };
type Named = { name: string; title?: string; countries?: string[] };

export type FaqItem = { q: string; a: string };

import { joinList, type Translator } from "@/i18n/core";

const HE: Translator = { lang: "he", t: (s) => s, tf: (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? "")), at: (x) => `ב${x}` };

export function countryFaq(opts: {
  country: string;
  rests: Rest[];
  /** Restaurant towns in the destination's own spelling, most restaurants first. */
  cities: string[];
  products: number;
  chains: string[];
  rabbis: Named[];
}, /** The page's language; the texts are written in Hebrew and looked up in its dictionary. */ T: Translator = HE): FaqItem[] {
  const { country, rests, cities, products, chains, rabbis } = opts;
  const { t, tf } = T;
  const c = t(country);
  const at = T.at(country);
  const and = (xs: string[]) => joinList(xs, T.lang);
  const out: FaqItem[] = [];
  if (rests.length) {
    const vaad = rests.filter((r) => r.authority === "vaad").length;
    const rec = rests.length - vaad;
    const where = cities.length ? and(cities.slice(0, 5).map((x) => T.at(x))) : "";
    out.push({
      q: tf("כמה מסעדות כשרות יש ב{a}?", { a: c, in: at }),
      a:
        tf(where ? "באתר כשר כשר רשומות {n} מסעדות ועסקי מזון כשרים ב{a}, {b}." : "באתר כשר כשר רשומות {n} מסעדות ועסקי מזון כשרים ב{a}.", { n: rests.length, a: c, in: at, b: where }) +
        " " +
        (vaad && rec
          ? tf("{a} מהן בפיקוח ועד רבני אירופה ו-{b} בהמלצתו.", { a: vaad, b: rec })
          : vaad
            ? t("כולן בפיקוח ועד רבני אירופה.")
            : t("כולן בהמלצת ועד רבני אירופה.")) +
        " " +
        t("בכל מסעדה מופיעים סוג הכשרות, הרב האחראי ופרטי ההשגחה."),
    });
  }
  if (products) {
    out.push({
      q: tf("איפה קונים מוצרים כשרים ב{a}?", { a: c, in: at }),
      a:
        tf(chains.length ? "{n} מוצרים מהסופרמרקט ב{a} נבדקו ואושרו ע״י רבני ועד רבני אירופה, והם נמכרים ברשתות {b}." : "{n} מוצרים מהסופרמרקט ב{a} נבדקו ואושרו ע״י רבני ועד רבני אירופה.", {
          n: products,
          a: c,
          in: at,
          b: and(chains.map(t)),
        }) +
        " " +
        t("אפשר לחפש מוצר לפי שם או לסרוק את הברקוד שלו בעמוד המוצרים."),
    });
  }
  const responsible = rabbis.filter((r) => r.countries?.includes(country));
  if (responsible.length) {
    out.push({
      q: tf("מי הרב האחראי על הכשרות ב{a}?", { a: c, in: at }),
      a: `${and(responsible.map((r) => (r.title ? `${t(r.name)} (${t(r.title)})` : t(r.name))))}. ${t("אפשר לשלוח שאלה לרב דרך עמוד שאלות ותשובות.")}`,
    });
  }
  if (out.length) {
    out.push({
      q: tf("מה עושים אם מסעדה או מוצר ב{a} לא מופיעים ברשימה?", { a: c, in: at }),
      a: t("מסעדה שלא מופיעה ברשימה אינה בפיקוח ועד רבני אירופה או בהמלצתו. מוצר שלא מופיע אפשר לשלוח לבדיקה בעמוד המוצרים, ועל כל שאלה אחרת אפשר לשאול את הרב."),
    });
  }
  return out;
}
