/**
 * Search-engine build step (runs after `vite build`).
 *
 * The site is a React app: without this, every address returns the same empty index.html, so Google,
 * WhatsApp/Facebook previews and AI crawlers see one title and no content for all pages, and on
 * GitHub Pages every inner page answers with a 404 status.
 *
 * For each public address this writes dist/<path>/index.html with its own title, description,
 * canonical link, share preview (Open Graph) and structured data (schema.org JSON-LD), plus a plain
 * HTML copy of the page's main text and links. React replaces that copy when it starts, so visitors
 * see the same site as before. It also writes sitemap.xml, robots.txt and _redirects (old
 * kosher-kosher.com addresses → new ones, used by Cloudflare Pages).
 *
 * Content: the admin's live content from Supabase when reachable, otherwise the lists in src/data.
 *
 * Indexing is on only when SITE_URL is set (the official domain, e.g. https://kosher-kosher.com).
 * Without it (the GitHub Pages preview) every page carries noindex, so the preview never competes
 * with the official site in Google.
 */
import fs from "node:fs";
import path from "node:path";
import { createServer, loadEnv, type Plugin } from "vite";
import { makeTranslator, type Translator } from "../src/i18n/core";

type Dict = Record<string, any>;
type PageMeta = {
  path: string;
  title: string;
  description: string;
  image?: string;
  type?: "website" | "article" | "profile";
  jsonLd?: Dict[];
  /** Main text and links, written into the page for crawlers that don't run JavaScript. */
  body: string;
  priority?: number;
  noindex?: boolean;
};

/**
 * Site languages. Hebrew lives at the existing addresses; another language adds an entry with its
 * prefix ("/en") and the build writes its pages, hreflang links and sitemap entries.
 */
export const LANGS: { code: string; prefix: string; locale: string; dir: "rtl" | "ltr" }[] = [
  { code: "he", prefix: "", locale: "he_IL", dir: "rtl" },
  { code: "en", prefix: "/en", locale: "en_US", dir: "ltr" },
  { code: "fr", prefix: "/fr", locale: "fr_FR", dir: "ltr" },
  { code: "el", prefix: "/el", locale: "el_GR", dir: "ltr" },
];
type Lang = (typeof LANGS)[number];
const DEFAULT_LANG = LANGS[0];
const langPath = (l: Lang, p: string) => (l.prefix ? l.prefix + p : p);

const SITE_NAME = "כשר כשר";
const ORG_NAME = "ועד רבני אירופה";
const DEFAULT_TITLE = "כשר כשר · ועד רבני אירופה";
const DEFAULT_DESC =
  "הבית שלכם לכשרות בעולם, מבית ועד רבני אירופה. מסעדות כשרות בחו״ל, מוצרים מאושרים, שאלות ותשובות בכשרות ורב אחראי בכל יעד.";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const clip = (s: string, n = 155) => {
  const t = String(s ?? "").replace(/\s+/g, " ").replace(/\*/g, "").trim();
  return t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n - 1) > 60 ? t.lastIndexOf(" ", n - 1) : n - 1) + "…";
};
/** Same as citySlug in src/components/kasher/world/paths.ts. */
const citySlug = (c: Dict) => {
  const latin = (c.aliases as string[]).find((a) => /^[a-z][a-z .'-]*$/i.test(a)) ?? c.name;
  return latin.toLowerCase().trim().replace(/['.]/g, "").replace(/\s+/g, "-");
};
/** Same as norm in src/components/kasher/world/search.ts. */
const norm = (s: string) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0591-\u05C7]/g, "")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['"׳״`’?!,.:;()\-–/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
/** A restaurant's town, matched to the destination's city list (restaurants may use another spelling). */
const cityOf = (x: Dict, city: string) =>
  (x.cities as Dict[]).find((c) => c.name === city || (c.aliases as string[]).some((a) => norm(a) === norm(city)))?.name ?? city;
const plain = (s: string) => String(s ?? "").replace(/\*/g, "").trim();

/** Same filtering as src/lib/live-content.ts, so the static copy matches what visitors see. */
async function fetchLive(env: Dict): Promise<Dict[] | null> {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/content?select=collection,id,data&order=sort.asc&limit=5000`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    return (await res.json()) as Dict[];
  } catch {
    return null;
  }
}

function mergeLive(rows: Dict[] | null, data: Dict) {
  if (!rows?.length) return { ...data, live: false };
  const by: Record<string, Dict[]> = {};
  for (const r of rows) {
    if (!r?.data || typeof r.data !== "object") continue;
    const d = r.data;
    if (r.collection === "qa" && (d.pending === true || !d.a)) continue;
    (by[r.collection] ??= []).push(d);
  }
  const owned = new Set<string>((by.meta?.find((m) => m.id === "imported")?.collections as string[]) ?? []);
  const pick = (c: string, fallback: Dict[]) => (owned.has(c) ? by[c] ?? [] : by[c]?.length ? by[c] : fallback);
  const geo = { ...data.geo };
  for (const r of by.restaurants ?? []) {
    const [lat, lon] = [Number(r.lat), Number(r.lon)];
    if (r.lat != null && r.lon != null && !isNaN(lat) && !isNaN(lon)) geo[r.id] = r.geoApprox ? [lat, lon, true] : [lat, lon];
  }
  return {
    ...data,
    restaurants: pick("restaurants", data.restaurants),
    products: pick("products", data.products),
    supermarkets: pick("supermarkets", data.supermarkets),
    qa: pick("qa", data.qa),
    updates: by.updates ?? data.updates,
    rabbis: by.rabbis?.length ? by.rabbis : data.rabbis,
    pages: Object.fromEntries((by.pages ?? []).map((p) => [p.id, p])),
    geo,
    live: true,
  };
}

function buildPages(d: Dict, abs: (p: string) => string, media: (p?: string) => string | undefined, T: Translator): PageMeta[] {
  const { t, tf, at } = T;
  const restaurants: Dict[] = d.restaurants.filter((r: Dict) => r?.id && r?.name);
  const slug = (r: Dict) => String(r.id).slice(-6).toLowerCase();
  const rPath = (r: Dict) => `/restaurants/${slug(r)}`;
  const qa: Dict[] = d.qa.filter((q: Dict) => q && !q.pending && q.a && q.q);
  const destinations: Dict[] = d.destinations;
  const rabbis: Dict[] = d.rabbis.filter((r: Dict) => r?.id && r?.name);
  const SITE = t(SITE_NAME);
  const ORG = t(ORG_NAME);

  const link = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`;
  const list = (items: string[]) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>` : "");
  const section = (h1: string, intro: string, rest = "") => `<h1>${esc(h1)}</h1>${intro ? `<p>${esc(intro)}</p>` : ""}${rest}`;

  const org = {
    "@type": "Organization",
    "@id": abs("/#org"),
    name: ORG,
    alternateName: [SITE_NAME, "כשרכשר", "Kosher Kosher", "Vaad Rabbanei Europe", ...(T.lang === "he" ? [] : [ORG_NAME])],
    url: abs("/"),
    logo: media("favicon-v5.svg"),
  };
  const crumbs = (...items: [string, string][]) => ({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [[t("ראשי"), "/"], ...items].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(p) })),
  });

  const pages: PageMeta[] = [];
  const worldOf = (x: Dict) => tf("כשרות ב{a}", { a: t(x.name), in: at(x.name) });

  pages.push({
    path: "/",
    title: t(DEFAULT_TITLE),
    description: t(DEFAULT_DESC),
    priority: 1,
    jsonLd: [
      { "@context": "https://schema.org", ...org },
      { "@context": "https://schema.org", "@type": "WebSite", "@id": abs("/#site"), name: SITE, alternateName: t(DEFAULT_TITLE), url: abs("/"), inLanguage: T.lang, publisher: { "@id": abs("/#org") } },
    ],
    body: section(
      t("כשר כשר · הבית שלכם לכשרות בעולם"),
      t("מסעדות כשרות בחו״ל, מוצרים מאושרים בסופרמרקט, שאלות ותשובות בכשרות ורבני ועד רבני אירופה בכל יעד."),
      `<h2>${esc(t("יעדים"))}</h2>${list(destinations.map((x) => link(`/world/${x.code.toLowerCase()}`, worldOf(x))))}`,
    ),
  });

  pages.push({
    path: "/restaurants",
    title: t("מסעדות כשרות בחו״ל"),
    description: tf("{n} מסעדות כשרות בחו״ל בהשגחת ועד רבני אירופה ובהמלצתו: תאילנד, קפריסין, יוון, דובאי ועוד. סוג הכשרות, המשגיח, שעות וכתובת לכל מסעדה.", { n: restaurants.length }),
    priority: 0.9,
    jsonLd: [
      crumbs([t("מסעדות כשרות"), "/restaurants"]),
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: t("מסעדות כשרות"),
        itemListElement: restaurants.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: abs(rPath(r)), name: plain(t(r.name)) })),
      },
    ],
    body: section(
      t("מסעדות כשרות"),
      t("מסעדות בכשרות ועד רבני אירופה ובהמלצתו. סננו לפי יעד וסוג, ובדקו את פרטי ההשגחה לפני שמגיעים."),
      list(restaurants.map((r) => `${link(rPath(r), t(r.name))} · ${esc(t(r.city))}${r.country ? `, ${esc(t(r.country))}` : ""} · ${esc(t(r.type ?? ""))}`)),
    ),
  });

  for (const r of restaurants) {
    const g = d.geo[r.id];
    const where = [r.city, r.country].filter(Boolean).map((x) => t(x)).join(", ");
    // "in Athens, Greece": the preposition goes on the town only.
    const atWhere = [r.city ? at(r.city) : r.country ? at(r.country) : "", r.city && r.country ? t(r.country) : ""].filter(Boolean).join(", ");
    const name = t(r.name);
    const description = r.description ? t(r.description) : "";
    const desc =
      clip(description) ||
      clip(tf("{a}: מסעדה {b} כשרה ב{c}. בהשגחת {d}. כתובת, שעות פתיחה ופרטי הכשרות.", { a: name, b: t(r.type ?? ""), c: where, in: atWhere, d: r.supervisor ? t(r.supervisor) : ORG }));
    const img = media(r.img);
    pages.push({
      path: rPath(r),
      title: tf("{a} · מסעדה כשרה ב{b}", { a: name, b: t(r.city), in: at(r.city) }),
      description: desc,
      image: img,
      priority: 0.8,
      jsonLd: [
        crumbs([t("מסעדות כשרות"), "/restaurants"], [plain(name), rPath(r)]),
        {
          "@context": "https://schema.org",
          "@type": r.category && r.category !== "מסעדה" ? "FoodEstablishment" : "Restaurant",
          name: plain(name),
          description: desc,
          url: abs(rPath(r)),
          ...(img ? { image: img } : {}),
          servesCuisine: T.lang === "he" ? ["Kosher", "כשר"] : ["Kosher"],
          address: { "@type": "PostalAddress", ...(r.address ? { streetAddress: t(r.address) } : {}), addressLocality: t(r.city), addressCountry: r.countryCode },
          ...(r.phone ? { telephone: r.phone } : {}),
          ...(g && !g[2] ? { geo: { "@type": "GeoCoordinates", latitude: g[0], longitude: g[1] } } : {}),
          ...(r.website ? { sameAs: [r.website] } : {}),
          ...(r.wolt ? { hasMenu: r.wolt } : {}),
        },
      ],
      body: section(
        tf("{a} · מסעדה כשרה ב{b}", { a: name, b: where, in: atWhere }),
        description,
        list(
          [
            r.type && tf("סוג: {a}", { a: `${t(r.type)}${r.level ? ` · ${t(r.level)}` : ""}` }),
            r.supervisor && tf("השגחה: {a}", { a: t(r.supervisor) }),
            r.rabbi && tf("רב אחראי: {a}", { a: t(r.rabbi) }),
            r.address && tf("כתובת: {a}", { a: t(r.address) }),
            r.hours && tf("שעות: {a}", { a: t(r.hours) }),
          ]
            .filter(Boolean)
            .map((x) => esc(x)),
        ) +
          `<p>${(() => {
            const x = destinations.find((y) => y.code === r.countryCode);
            const c = x && (x.cities as Dict[]).find((y) => y.name === cityOf(x, r.city));
            return c ? `${link(`/world/${x.code.toLowerCase()}/${citySlug(c)}`, tf("עוד מסעדות כשרות ב{a}", { a: t(c.name), in: at(c.name) }))} · ` : "";
          })()}${link(`/world/${String(r.countryCode).toLowerCase()}`, tf("כל הכשרות ב{a}", { a: t(r.country), in: at(r.country) }))} · ${link("/restaurants", t("כל המסעדות הכשרות"))}</p>`,
      ),
    });
  }

  pages.push({
    path: "/world",
    title: t("כשרות לפי מדינות"),
    description: t("לאן נוסעים? מדריך כשרות לפי מדינה: מסעדות כשרות, מוצרים מאושרים בסופר, מלונות ורב אחראי בתאילנד, קפריסין, יוון, הונגריה, דובאי ועוד."),
    priority: 0.9,
    jsonLd: [crumbs([t("כשרות בעולם"), "/world"])],
    body: section(
      t("כשרות בעולם"),
      t("חפשו מדינה, עיר או מסעדה, ותראו מה כשר שם לפני שאורזים."),
      list(destinations.map((x) => `${link(`/world/${x.code.toLowerCase()}`, worldOf(x))} · ${esc(t(x.blurb))}`)),
    ),
  });

  for (const x of destinations) {
    const here = restaurants.filter((r) => r.countryCode === x.code);
    const p = `/world/${x.code.toLowerCase()}`;
    const cities = (x.cities ?? []).map((c: Dict) => c.name);
    const xn = t(x.name);
    // Same inputs as the FAQ on the country page (CountryPage.tsx), so both show the same answers.
    const counts = new Map<string, number>();
    for (const r of restaurants.filter((r) => r.country === x.name)) counts.set(cityOf(x, r.city), (counts.get(cityOf(x, r.city)) ?? 0) + 1);
    const faq: Dict[] = d.countryFaq
      ? d.countryFaq(
          {
            country: x.name,
            rests: restaurants.filter((r) => r.country === x.name),
            cities: [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c),
            products: d.products.filter((pr: Dict) => pr.country === x.name).length,
            chains: (d.supermarkets ?? []).filter((c: Dict) => c.country === x.name).map((c: Dict) => c.name),
            rabbis,
          },
          T,
        )
      : [];
    const cityList = cities.slice(0, 4).map((c: string) => t(c)).join(", ");
    pages.push({
      path: p,
      title: tf("כשרות ב{a}: מסעדות, מוצרים וסופרים", { a: xn, in: at(x.name) }),
      description: clip(
        `${tf(here.length ? "מדריך כשרות ב{a}: {n} מסעדות כשרות" : "מדריך כשרות ב{a}", { a: xn, in: at(x.name), n: here.length })}${cities.length ? ` ${tf("ב{a}", { a: cityList, in: at(cities[0]) + (cities.length > 1 ? ", " + cities.slice(1, 4).map((c: string) => t(c)).join(", ") : "") })}` : ""}${t(", מוצרים כשרים בסופרמרקט ורב אחראי.")} ${t(x.blurb ?? "")}`,
        160,
      ),
      image: media(x.img),
      priority: 0.85,
      jsonLd: [
        crumbs([t("כשרות בעולם"), "/world"], [worldOf(x), p]),
        ...(faq.length
          ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f: Dict) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]
          : []),
      ],
      body: section(
        worldOf(x),
        t(x.blurb),
        (here.length ? `<h2>${esc(tf("מסעדות כשרות ב{a}", { a: xn, in: at(x.name) }))}</h2>${list(here.map((r) => `${link(rPath(r), t(r.name))} · ${esc(t(r.city))}`))}` : "") +
          (faq.length ? `<h2>${esc(t("שאלות נפוצות"))}</h2>${faq.map((f: Dict) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}` : "") +
          (cities.length
            ? `<h2>${esc(t("ערים"))}</h2>${list(
                (x.cities as Dict[]).map((c) =>
                  here.some((r) => cityOf(x, r.city) === c.name) ? link(`${p}/${citySlug(c)}`, tf("מסעדות כשרות ב{a}", { a: t(c.name), in: at(c.name) })) : esc(t(c.name)),
                ),
              )}`
            : ""),
      ),
    });

    // One page per city with restaurants: "מסעדות כשרות בבנגקוק" is what travellers search for.
    for (const c of x.cities ?? []) {
      const inCity = here.filter((r) => cityOf(x, r.city) === c.name);
      if (!inCity.length) continue;
      const cp = `${p}/${citySlug(c)}`;
      const cn = t(c.name);
      const types = [...new Set(inCity.map((r) => r.type).filter(Boolean))].map((y) => t(y)).join(", ");
      const title = tf("מסעדות כשרות ב{a}", { a: cn, in: at(c.name) });
      pages.push({
        path: cp,
        title: tf("מסעדות כשרות ב{a}, {b}", { a: cn, in: at(c.name), b: xn }),
        description: clip(
          tf("{n} מסעדות כשרות ב{a}{b} בהשגחת ועד רבני אירופה ובהמלצתו: {c}. כתובת, שעות ופרטי ההשגחה.", {
            n: inCity.length,
            a: cn,
            in: at(c.name),
            b: types ? ` (${types})` : "",
            c: inCity
              .slice(0, 3)
              .map((r) => plain(t(r.name)))
              .join(", "),
          }),
          160,
        ),
        image: media(inCity.find((r) => r.img)?.img) ?? media(x.img),
        priority: 0.85,
        jsonLd: [
          crumbs([t("כשרות בעולם"), "/world"], [worldOf(x), p], [title, cp]),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: title,
            itemListElement: inCity.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: abs(rPath(r)), name: plain(t(r.name)) })),
          },
        ],
        body: section(
          title,
          tf("{n} מסעדות ועסקי מזון כשרים ב{a}, {b}, בהשגחת ועד רבני אירופה ובהמלצתו.", { n: inCity.length, a: cn, in: at(c.name), b: xn }),
          list(inCity.map((r) => `${link(rPath(r), t(r.name))} · ${esc(t(r.type ?? ""))}${r.address ? ` · ${esc(t(r.address))}` : ""}`)) +
            `<p>${link(p, tf("כל הכשרות ב{a}", { a: xn, in: at(x.name) }))}</p>`,
        ),
      });
    }
  }

  pages.push({
    path: "/products",
    title: t("מוצרים כשרים בחו״ל"),
    description: t("מאגר מוצרים כשרים מהסופרמרקט בחו״ל שנבדקו ואושרו ע״י רבני ועד רבני אירופה. חיפוש לפי שם או ברקוד, סינון לפי סוג ומדינה, ושליחת מוצר לבדיקה."),
    priority: 0.8,
    jsonLd: [crumbs([t("מוצרים כשרים"), "/products"])],
    body: section(
      t("מוצרים כשרים"),
      t("מאגר מוצרים מהסופרמרקט שנבדקו ואושרו ע״י הרבנים."),
      list(
        d.products
          .filter((p: Dict) => p?.name)
          .map((p: Dict) => esc([t(p.name), p.brand, t(p.category)].filter(Boolean).join(" · "))),
      ),
    ),
  });

  pages.push({
    path: "/qa",
    title: t("שאלות ותשובות בכשרות"),
    description: t("שאלות נפוצות בכשרות עם תשובות מרבני ועד רבני אירופה: כשרות במסעדות ובחו״ל, בשר וחלב, ירקות עלים, יין, שבת ופסח. לא מצאתם? שאלו את הרב."),
    priority: 0.8,
    jsonLd: [
      crumbs([t("שאלות ותשובות"), "/qa"]),
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: qa.map((q) => ({ "@type": "Question", name: plain(t(q.q)), acceptedAnswer: { "@type": "Answer", text: plain(t(q.a)) } })),
      },
    ],
    body: section(
      t("שאלות ותשובות בכשרות"),
      t("שאלות נפוצות בכשרות, עם תשובות מרבני ועד רבני אירופה."),
      qa.map((q) => `<h2>${esc(t(q.q))}</h2><p>${esc(t(q.a))}</p>`).join(""),
    ),
  });

  pages.push({
    path: "/rabbis",
    title: t("רבני כשר כשר"),
    description: t("רבני ועד רבני אירופה שע״י תפארת ישראל, המשגיחים והמפקחים: מי אחראי על הכשרות בכל יעד, ההסמכות והאזורים של כל רב."),
    priority: 0.7,
    jsonLd: [crumbs([t("רבני כשר כשר"), "/rabbis"])],
    body: section(t("רבני כשר כשר"), t("ועד רבני אירופה שע״י תפארת ישראל"), list(rabbis.map((r) => `${link(`/rabbis/${r.id}`, t(r.name))} · ${esc(t(r.title ?? ""))}`))),
  });

  for (const r of rabbis) {
    const p = `/rabbis/${r.id}`;
    const name = t(r.name);
    const bio = r.bio ? t(r.bio) : "";
    const title = r.title ? t(r.title) : "";
    pages.push({
      path: p,
      title: name,
      description: clip(bio || `${name}, ${title} · ${ORG}.`),
      image: media(r.photo),
      type: "profile",
      priority: 0.6,
      jsonLd: [
        crumbs([t("רבני כשר כשר"), "/rabbis"], [plain(name), p]),
        {
          "@context": "https://schema.org",
          "@type": "Person",
          name: plain(name),
          ...(title ? { jobTitle: title } : {}),
          ...(media(r.photo) ? { image: media(r.photo) } : {}),
          ...(bio ? { description: bio } : {}),
          worksFor: { "@id": abs("/#org") },
          url: abs(p),
        },
      ],
      body: section(name, title, (bio ? `<p>${esc(bio)}</p>` : "") + list((r.countries ?? []).map((c: string) => esc(t(c))))),
    });
  }

  pages.push({
    path: "/updates",
    title: t("עדכוני כשרות"),
    description: t("הודעות רשמיות של ועד רבני אירופה: הענקת כשרות, חידוש תעודות, השעיה או הסרה של כשרות והודעות אזהרה לציבור."),
    priority: 0.7,
    jsonLd: [crumbs([t("עדכוני כשרות"), "/updates"])],
    body: section(t("עדכוני כשרות"), t("הודעות רשמיות של ועד רבני אירופה."), list(d.updates.map((u: Dict) => esc(`${u.date ?? ""} · ${t(u.text ?? "")}`)))),
  });

  pages.push({
    path: "/join",
    title: t("הצטרפות להשגחה"),
    description: t("בעלי מסעדה או עסק מזון בחו״ל? הגישו בקשה להצטרפות למערך הכשרות של ועד רבני אירופה או לקבלת המלצה והופעה באתר כשר כשר."),
    priority: 0.5,
    body: section(t("הצטרפות להשגחה"), t("בעלי מסעדה? ועד רבני אירופה מזמין אתכם להגיש בקשה להצטרפות למערך הכשרות.")),
  });

  const legal: [string, string][] = [
    ["/terms", "תקנון ותנאי שימוש"],
    ["/privacy", "מדיניות פרטיות"],
    ["/accessibility", "הצהרת נגישות"],
  ];
  for (const [p, h] of legal) pages.push({ path: p, title: t(h), description: tf("{a} · אתר כשר כשר של ועד רבני אירופה.", { a: t(h) }), priority: 0.2, body: section(t(h), "") });

  // Forms with no content of their own: keep out of search results.
  pages.push({ path: "/suggest", title: t("הצעת מלון"), description: t(DEFAULT_DESC), noindex: true, body: section(t("הצעת מלון או סופרמרקט"), "") });

  // Fill in an image for every page that has none, so shared links always get a preview.
  const fallback = media("images/place-th.jpg");
  for (const p of pages) p.image ??= fallback;
  return pages;
}

const NAV: [string, string][] = [
  ["/", "ראשי"],
  ["/restaurants", "מסעדות כשרות"],
  ["/world", "כשרות בעולם"],
  ["/products", "מוצרים כשרים"],
  ["/qa", "שאלות ותשובות"],
  ["/rabbis", "רבני כשר כשר"],
  ["/updates", "עדכוני כשרות"],
  ["/join", "הצטרפות להשגחה"],
];

function render(template: string, page: PageMeta, opts: { abs: (p: string) => string; href: (p: string) => string; index: boolean; lang: Lang; T: Translator }) {
  const site = opts.T.t(SITE_NAME);
  const fullTitle = page.path === "/" ? page.title : `${page.title} · ${site}`;
  const url = opts.abs(langPath(opts.lang, page.path));
  const robots = !opts.index || page.noindex ? "noindex, follow" : "index, follow, max-image-preview:large";
  const head = [
    `<title>${esc(fullTitle)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:site_name" content="${esc(site)}" />`,
    `<meta property="og:locale" content="${opts.lang.locale}" />`,
    ...LANGS.filter((l) => l !== opts.lang).map((l) => `<meta property="og:locale:alternate" content="${l.locale}" />`),
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${esc(opts.abs(langPath(l, page.path)))}" />`),
    `<link rel="alternate" hreflang="x-default" href="${esc(opts.abs(langPath(DEFAULT_LANG, page.path)))}" />`,
    `<meta property="og:type" content="${page.type ?? (page.path === "/" ? "website" : "article")}" />`,
    `<meta property="og:title" content="${esc(fullTitle)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    page.image ? `<meta property="og:image" content="${esc(page.image)}" />` : "",
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(page.jsonLd ?? []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`),
  ]
    .filter(Boolean)
    .join("\n    ");

  // The copy is invisible (React swaps it out on start) but readable for crawlers without JavaScript.
  const nav = `<nav>${NAV.map(([p, t]) => `<a href="${esc(opts.href(p))}">${esc(opts.T.t(t))}</a>`).join(" · ")}</nav>`;
  const body = page.body.replace(/href="(\/[^"]*)"/g, (_, p) => `href="${esc(opts.href(p))}"`);
  const snapshot = `<div id="root"><div style="opacity:0">${nav}<main>${body}</main></div></div>`;

  return template
    .replace(/<html[^>]*>/, `<html lang="${opts.lang.code}" dir="${opts.lang.dir}">`)
    // French and Greek headings don't use Manhattan (see index.css), so they skip downloading it.
    .replace(/\s*<link rel="preload" href="[^"]*Manhattan[^"]*"[^>]*>/, (m) => (opts.lang.code === "fr" || opts.lang.code === "el" ? "" : m))
    .replace(/<title>[\s\S]*?<\/title>\s*/, "")
    .replace(/<meta name="description"[^>]*>\s*/, "")
    .replace("</head>", `  ${head}\n  </head>`)
    .replace('<div id="root"></div>', snapshot);
}

export function seoPrerender(): Plugin {
  let outDir = "dist";
  let base = "/";
  let root = process.cwd();
  let mode = "production";
  return {
    name: "kasher-seo-prerender",
    apply: "build",
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
      base = c.base;
      root = c.root;
      mode = c.mode;
    },
    async closeBundle() {
      const env = { ...loadEnv(mode, root, ""), ...process.env } as Dict;
      const siteUrl = String(env.SITE_URL || "").replace(/\/$/, "");
      const index = !!siteUrl;
      // Without an official domain, links point at the GitHub Pages preview.
      const origin = siteUrl || `https://feigywilbush-hash.github.io${base.replace(/\/$/, "")}`;
      const baseNoSlash = base.replace(/\/$/, "");
      const abs = (p: string) => origin + (p === "/" ? "/" : p);
      const href = (p: string) => (p === "/" ? `${baseNoSlash}/` : baseNoSlash + p);
      const media = (p?: string) => (!p ? undefined : /^https?:/.test(p) ? p : origin + "/" + p.replace(/^\/+/, "").replace(new RegExp(`^${baseNoSlash.slice(1)}/`), ""));

      // Load the site's data files through Vite so their "@/..." imports resolve.
      const server = await createServer({
        configFile: false,
        root,
        base,
        logLevel: "error",
        resolve: { alias: { "@": path.resolve(root, "src") } },
        server: { middlewareMode: true, hmr: false },
        appType: "custom",
        optimizeDeps: { noDiscovery: true, include: [] },
      });
      let data: Dict;
      let faqModule: Dict = {};
      try {
        const load = (f: string) => server.ssrLoadModule(`/src/data/${f}.ts`);
        const [rest, geo, prod, qa, rab, dest, upd, sup] = await Promise.all(
          ["restaurants", "restaurant-geo", "products", "qa", "rabbis", "destinations", "kashrut-updates", "supermarkets"].map(load),
        );
        faqModule = await server.ssrLoadModule("/src/components/kasher/world/faq.ts");
        data = {
          restaurants: rest.RESTAURANTS,
          geo: geo.RESTAURANT_GEO,
          products: prod.PRODUCTS,
          qa: qa.QA,
          rabbis: rab.ALL_RABBIS,
          destinations: dest.DESTINATIONS,
          updates: upd.KASHRUT_UPDATES,
          supermarkets: sup.SUPERMARKETS,
        };
      } finally {
        await server.close();
      }
      data = mergeLive(await fetchLive(env), data);

      const template = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
      // Every page in every language: /restaurants, /en/restaurants, /fr/restaurants, /el/restaurants.
      const dicts: Record<string, Record<string, string>> = {};
      for (const l of LANGS) {
        const f = path.join(root, "src/i18n/dict", `${l.code}.json`);
        dicts[l.code] = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
      }
      let pages: PageMeta[] = [];
      let written = 0;
      for (const l of LANGS) {
        const T = makeTranslator(l.code, dicts[l.code]);
        const absL = (p: string) => abs(langPath(l, p));
        const hrefL = (p: string) => href(langPath(l, p));
        const built = buildPages({ ...data, countryFaq: faqModule.countryFaq }, absL, media, T);
        if (l === DEFAULT_LANG) pages = built;
        for (const page of built) {
          const p = langPath(l, page.path);
          const file = p === "/" ? path.join(outDir, "index.html") : path.join(outDir, p, "index.html");
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, render(template, page, { abs, href: hrefL, index, lang: l, T }));
          written++;
        }
      }

      // Addresses with no page of their own (report forms, unknown links) get the plain app, marked noindex.
      const shell = template.replace("</head>", `  <meta name="robots" content="noindex" />\n  </head>`);
      fs.writeFileSync(path.join(outDir, "404.html"), shell);

      const today = new Date().toISOString().slice(0, 10);
      const listed = pages.filter((p) => !p.noindex);
      fs.writeFileSync(
        path.join(outDir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${listed
          .flatMap((p) =>
            LANGS.map((l) => {
              const alts = LANGS.length > 1 ? LANGS.map((a) => `<xhtml:link rel="alternate" hreflang="${a.code}" href="${esc(abs(langPath(a, p.path)))}"/>`).join("") : "";
              return `  <url><loc>${esc(abs(langPath(l, p.path)))}</loc>${alts}<lastmod>${today}</lastmod><priority>${(p.priority ?? 0.5).toFixed(1)}</priority></url>`;
            }),
          )
          .join("\n")}\n</urlset>\n`,
      );
      fs.writeFileSync(
        path.join(outDir, "robots.txt"),
        index
          ? [
              "# Search engines and AI assistants are welcome to read the public pages.",
              ...["Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot"].map(
                (b) => `User-agent: ${b}\nAllow: /\nDisallow: /admin\nDisallow: /mashgiach\n`,
              ),
              "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /mashgiach\n",
              `Sitemap: ${origin}/sitemap.xml\n`,
            ].join("\n")
          : `# Preview copy: the official site is indexed from its own domain.\nUser-agent: *\nAllow: /\n`,
      );

      // llms.txt: a short plain-text map of the site for AI assistants (ChatGPT, Claude, Perplexity).
      const byPath = new Map(pages.map((p) => [p.path, p]));
      const line = (p: string) => {
        const pg = byPath.get(p);
        return pg ? `- [${pg.title}](${abs(p)}): ${pg.description}` : "";
      };
      fs.writeFileSync(
        path.join(outDir, "llms.txt"),
        [
          `# ${SITE_NAME} · ${ORG_NAME}`,
          "",
          `> ${DEFAULT_DESC}`,
          "",
          "האתר הרשמי של ועד רבני אירופה שע״י תפארת ישראל: רשימת המסעדות והעסקים שבהשגחת הוועד ובהמלצתו, מוצרים כשרים שאושרו בסופרמרקטים בחו״ל, תשובות הלכתיות של רבני הוועד והודעות כשרות רשמיות.",
          "",
          "## עמודים ראשיים",
          ...["/restaurants", "/world", "/products", "/qa", "/rabbis", "/updates", "/join"].map(line),
          "",
          "## כשרות לפי יעד",
          ...pages.filter((p) => /^\/world\/[a-z]{2}(\/|$)/.test(p.path)).map((p) => line(p.path)),
          "",
          "## מסעדות",
          ...pages.filter((p) => p.path.startsWith("/restaurants/")).map((p) => line(p.path)),
          "",
          "## Other languages",
          "The whole site is also available in English, French and Greek, at the same addresses with a language prefix:",
          ...LANGS.filter((l) => l !== DEFAULT_LANG).map((l) => `- [${makeTranslator(l.code, dicts[l.code]).t(DEFAULT_TITLE)}](${abs(langPath(l, "/"))}) (${l.code})`),
          "",
        ]
          .filter((l, i, arr) => l !== "" || arr[i - 1] !== "")
          .join("\n"),
      );

      // Old kosher-kosher.com addresses → new pages (Cloudflare Pages reads this file; GitHub Pages ignores it).
      const redirects: string[] = [
        ...data.restaurants.filter((r: Dict) => r?.id).map((r: Dict) => `/businesses/${r.id} /restaurants/${String(r.id).slice(-6).toLowerCase()} 301`),
        "/businesses /restaurants 301",
        "/questions /qa 301",
        "/sefer-qa /qa 301",
        "/scan /products 301",
        "/liquor /products 301",
        "/kashrut-check /products 301",
        "/request-kosher /join 301",
        "/travel-guide /world 301",
        "/map /restaurants 301",
        "/rabbi-recommendations /rabbis 301",
        "/privacy-policy /privacy 301",
        "/terms-of-use /terms 301",
        "/kashrut-report /restaurants 302",
        "/contact / 302",
        "/admin-contact / 302",
        "/mashgiach-login /mashgiach 301",
      ];
      fs.writeFileSync(path.join(outDir, "_redirects"), redirects.join("\n") + "\n");

      console.log(
        `\n[seo] ${written} pages (${LANGS.length} languages), sitemap, robots, ${redirects.length} redirects · content: ${data.live ? "live (Supabase)" : "src/data"} · indexing: ${index ? `on (${origin})` : "off (preview, set SITE_URL to turn on)"}`,
      );
    },
  };
}
