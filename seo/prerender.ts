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
export const LANGS: { code: string; prefix: string; locale: string; dir: "rtl" | "ltr" }[] = [{ code: "he", prefix: "", locale: "he_IL", dir: "rtl" }];
const DEFAULT_LANG = LANGS[0];
const langPath = (l: (typeof LANGS)[number], p: string) => (l.prefix ? l.prefix + (p === "/" ? "" : p) || "/" : p);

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

function buildPages(d: Dict, abs: (p: string) => string, media: (p?: string) => string | undefined): PageMeta[] {
  const restaurants: Dict[] = d.restaurants.filter((r: Dict) => r?.id && r?.name);
  const slug = (r: Dict) => String(r.id).slice(-6).toLowerCase();
  const rPath = (r: Dict) => `/restaurants/${slug(r)}`;
  const qa: Dict[] = d.qa.filter((q: Dict) => q && !q.pending && q.a && q.q);
  const destinations: Dict[] = d.destinations;
  const rabbis: Dict[] = d.rabbis.filter((r: Dict) => r?.id && r?.name);

  const link = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`;
  const list = (items: string[]) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>` : "");
  const section = (h1: string, intro: string, rest = "") => `<h1>${esc(h1)}</h1>${intro ? `<p>${esc(intro)}</p>` : ""}${rest}`;

  const org = {
    "@type": "Organization",
    "@id": abs("/#org"),
    name: ORG_NAME,
    alternateName: [SITE_NAME, "כשרכשר", "Kosher Kosher", "Vaad Rabbanei Europe"],
    url: abs("/"),
    logo: media("favicon-v5.svg"),
  };
  const crumbs = (...items: [string, string][]) => ({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [["ראשי", "/"], ...items].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(p) })),
  });

  const pages: PageMeta[] = [];

  pages.push({
    path: "/",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESC,
    priority: 1,
    jsonLd: [
      { "@context": "https://schema.org", ...org },
      { "@context": "https://schema.org", "@type": "WebSite", "@id": abs("/#site"), name: SITE_NAME, alternateName: "כשר כשר · ועד רבני אירופה", url: abs("/"), inLanguage: "he", publisher: { "@id": abs("/#org") } },
    ],
    body: section(
      "כשר כשר · הבית שלכם לכשרות בעולם",
      "מסעדות כשרות בחו״ל, מוצרים מאושרים בסופרמרקט, שאלות ותשובות בכשרות ורבני ועד רבני אירופה בכל יעד.",
      `<h2>יעדים</h2>${list(destinations.map((x) => link(`/world/${x.code.toLowerCase()}`, `כשרות ב${x.name}`)))}`,
    ),
  });

  pages.push({
    path: "/restaurants",
    title: "מסעדות כשרות בחו״ל",
    description: `${restaurants.length} מסעדות כשרות בחו״ל בהשגחת ועד רבני אירופה ובהמלצתו: תאילנד, קפריסין, יוון, דובאי ועוד. סוג הכשרות, המשגיח, שעות וכתובת לכל מסעדה.`,
    priority: 0.9,
    jsonLd: [
      crumbs(["מסעדות כשרות", "/restaurants"]),
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "מסעדות כשרות",
        itemListElement: restaurants.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: abs(rPath(r)), name: plain(r.name) })),
      },
    ],
    body: section(
      "מסעדות כשרות",
      "מסעדות בכשרות ועד רבני אירופה ובהמלצתו. סננו לפי יעד וסוג, ובדקו את פרטי ההשגחה לפני שמגיעים.",
      list(restaurants.map((r) => `${link(rPath(r), r.name)} · ${esc(r.city)}${r.country ? `, ${esc(r.country)}` : ""} · ${esc(r.type ?? "")}`)),
    ),
  });

  for (const r of restaurants) {
    const g = d.geo[r.id];
    const where = [r.city, r.country].filter(Boolean).join(", ");
    const desc =
      clip(r.description) ||
      clip(`${r.name}: מסעדה ${r.type ?? ""} כשרה ב${where}. בהשגחת ${r.supervisor || ORG_NAME}. כתובת, שעות פתיחה ופרטי הכשרות.`);
    const img = media(r.img);
    pages.push({
      path: rPath(r),
      title: `${r.name} · מסעדה כשרה ב${r.city}`,
      description: desc,
      image: img,
      priority: 0.8,
      jsonLd: [
        crumbs(["מסעדות כשרות", "/restaurants"], [plain(r.name), rPath(r)]),
        {
          "@context": "https://schema.org",
          "@type": r.category && r.category !== "מסעדה" ? "FoodEstablishment" : "Restaurant",
          name: plain(r.name),
          description: desc,
          url: abs(rPath(r)),
          ...(img ? { image: img } : {}),
          servesCuisine: ["Kosher", "כשר"],
          address: { "@type": "PostalAddress", ...(r.address ? { streetAddress: r.address } : {}), addressLocality: r.city, addressCountry: r.countryCode },
          ...(r.phone ? { telephone: r.phone } : {}),
          ...(g && !g[2] ? { geo: { "@type": "GeoCoordinates", latitude: g[0], longitude: g[1] } } : {}),
          ...(r.website ? { sameAs: [r.website] } : {}),
          ...(r.wolt ? { hasMenu: r.wolt } : {}),
        },
      ],
      body: section(
        `${r.name} · מסעדה כשרה ב${where}`,
        r.description,
        list(
          [
            r.type && `סוג: ${r.type}${r.level ? ` · ${r.level}` : ""}`,
            r.supervisor && `השגחה: ${r.supervisor}`,
            r.rabbi && `רב אחראי: ${r.rabbi}`,
            r.address && `כתובת: ${r.address}`,
            r.hours && `שעות: ${r.hours}`,
          ]
            .filter(Boolean)
            .map((x) => esc(x)),
        ) +
          `<p>${(() => {
            const x = destinations.find((y) => y.code === r.countryCode);
            const c = x && (x.cities as Dict[]).find((y) => y.name === cityOf(x, r.city));
            return c ? `${link(`/world/${x.code.toLowerCase()}/${citySlug(c)}`, `עוד מסעדות כשרות ב${c.name}`)} · ` : "";
          })()}${link(`/world/${String(r.countryCode).toLowerCase()}`, `כל הכשרות ב${r.country}`)} · ${link("/restaurants", "כל המסעדות הכשרות")}</p>`,
      ),
    });
  }

  pages.push({
    path: "/world",
    title: "כשרות לפי מדינות",
    description: "לאן נוסעים? מדריך כשרות לפי מדינה: מסעדות כשרות, מוצרים מאושרים בסופר, מלונות ורב אחראי בתאילנד, קפריסין, יוון, הונגריה, דובאי ועוד.",
    priority: 0.9,
    jsonLd: [crumbs(["כשרות בעולם", "/world"])],
    body: section(
      "כשרות בעולם",
      "חפשו מדינה, עיר או מסעדה, ותראו מה כשר שם לפני שאורזים.",
      list(destinations.map((x) => `${link(`/world/${x.code.toLowerCase()}`, `כשרות ב${x.name}`)} · ${esc(x.blurb)}`)),
    ),
  });

  for (const x of destinations) {
    const here = restaurants.filter((r) => r.countryCode === x.code);
    const p = `/world/${x.code.toLowerCase()}`;
    const cities = (x.cities ?? []).map((c: Dict) => c.name);
    // Same inputs as the FAQ on the country page (CountryPage.tsx), so both show the same answers.
    const counts = new Map<string, number>();
    for (const r of restaurants.filter((r) => r.country === x.name)) counts.set(cityOf(x, r.city), (counts.get(cityOf(x, r.city)) ?? 0) + 1);
    const faq: Dict[] = d.countryFaq
      ? d.countryFaq({
          country: x.name,
          rests: restaurants.filter((r) => r.country === x.name),
          cities: [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c),
          products: d.products.filter((pr: Dict) => pr.country === x.name).length,
          chains: (d.supermarkets ?? []).filter((c: Dict) => c.country === x.name).map((c: Dict) => c.name),
          rabbis,
        })
      : [];
    pages.push({
      path: p,
      title: `כשרות ב${x.name}: מסעדות, מוצרים וסופרים`,
      description: clip(
        `מדריך כשרות ב${x.name}${here.length ? `: ${here.length} מסעדות כשרות` : ""}${cities.length ? ` ב${cities.slice(0, 4).join(", ")}` : ""}, מוצרים כשרים בסופרמרקט ורב אחראי. ${x.blurb ?? ""}`,
        160,
      ),
      image: media(x.img),
      priority: 0.85,
      jsonLd: [
        crumbs(["כשרות בעולם", "/world"], [`כשרות ב${x.name}`, p]),
        ...(faq.length
          ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f: Dict) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]
          : []),
      ],
      body: section(
        `כשרות ב${x.name}`,
        x.blurb,
        (here.length ? `<h2>מסעדות כשרות ב${esc(x.name)}</h2>${list(here.map((r) => `${link(rPath(r), r.name)} · ${esc(r.city)}`))}` : "") +
          (faq.length ? `<h2>שאלות נפוצות</h2>${faq.map((f: Dict) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}` : "") +
          (cities.length
            ? `<h2>ערים</h2>${list(
                (x.cities as Dict[]).map((c) =>
                  here.some((r) => cityOf(x, r.city) === c.name) ? link(`${p}/${citySlug(c)}`, `מסעדות כשרות ב${c.name}`) : esc(c.name),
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
      const types = [...new Set(inCity.map((r) => r.type).filter(Boolean))].join(", ");
      pages.push({
        path: cp,
        title: `מסעדות כשרות ב${c.name}, ${x.name}`,
        description: clip(
          `${inCity.length} מסעדות כשרות ב${c.name}${types ? ` (${types})` : ""} בהשגחת ועד רבני אירופה ובהמלצתו: ${inCity
            .slice(0, 3)
            .map((r) => plain(r.name))
            .join(", ")}. כתובת, שעות ופרטי ההשגחה.`,
          160,
        ),
        image: media(inCity.find((r) => r.img)?.img) ?? media(x.img),
        priority: 0.85,
        jsonLd: [
          crumbs(["כשרות בעולם", "/world"], [`כשרות ב${x.name}`, p], [`מסעדות כשרות ב${c.name}`, cp]),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: `מסעדות כשרות ב${c.name}`,
            itemListElement: inCity.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: abs(rPath(r)), name: plain(r.name) })),
          },
        ],
        body: section(
          `מסעדות כשרות ב${c.name}`,
          `${inCity.length} מסעדות ועסקי מזון כשרים ב${c.name}, ${x.name}, בהשגחת ועד רבני אירופה ובהמלצתו.`,
          list(inCity.map((r) => `${link(rPath(r), r.name)} · ${esc(r.type ?? "")}${r.address ? ` · ${esc(r.address)}` : ""}`)) +
            `<p>${link(p, `כל הכשרות ב${x.name}`)}</p>`,
        ),
      });
    }
  }

  pages.push({
    path: "/products",
    title: "מוצרים כשרים בחו״ל",
    description: "מאגר מוצרים כשרים מהסופרמרקט בחו״ל שנבדקו ואושרו ע״י רבני ועד רבני אירופה. חיפוש לפי שם או ברקוד, סינון לפי סוג ומדינה, ושליחת מוצר לבדיקה.",
    priority: 0.8,
    jsonLd: [crumbs(["מוצרים כשרים", "/products"])],
    body: section(
      "מוצרים כשרים",
      "מאגר מוצרים מהסופרמרקט שנבדקו ואושרו ע״י הרבנים.",
      list(
        d.products
          .filter((p: Dict) => p?.name)
          .map((p: Dict) => esc([p.name, p.brand, p.category].filter(Boolean).join(" · "))),
      ),
    ),
  });

  pages.push({
    path: "/qa",
    title: "שאלות ותשובות בכשרות",
    description: "שאלות נפוצות בכשרות עם תשובות מרבני ועד רבני אירופה: כשרות במסעדות ובחו״ל, בשר וחלב, ירקות עלים, יין, שבת ופסח. לא מצאתם? שאלו את הרב.",
    priority: 0.8,
    jsonLd: [
      crumbs(["שאלות ותשובות", "/qa"]),
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: qa.map((q) => ({ "@type": "Question", name: plain(q.q), acceptedAnswer: { "@type": "Answer", text: plain(q.a) } })),
      },
    ],
    body: section(
      "שאלות ותשובות בכשרות",
      "שאלות נפוצות בכשרות, עם תשובות מרבני ועד רבני אירופה.",
      qa.map((q) => `<h2>${esc(q.q)}</h2><p>${esc(q.a)}</p>`).join(""),
    ),
  });

  pages.push({
    path: "/rabbis",
    title: "רבני כשר כשר",
    description: "רבני ועד רבני אירופה שע״י תפארת ישראל, המשגיחים והמפקחים: מי אחראי על הכשרות בכל יעד, ההסמכות והאזורים של כל רב.",
    priority: 0.7,
    jsonLd: [crumbs(["רבני כשר כשר", "/rabbis"])],
    body: section("רבני כשר כשר", "ועד רבני אירופה שע״י תפארת ישראל", list(rabbis.map((r) => `${link(`/rabbis/${r.id}`, r.name)} · ${esc(r.title ?? "")}`))),
  });

  for (const r of rabbis) {
    const p = `/rabbis/${r.id}`;
    pages.push({
      path: p,
      title: r.name,
      description: clip(r.bio || `${r.name}, ${r.title ?? ""} · ${ORG_NAME}.`),
      image: media(r.photo),
      type: "profile",
      priority: 0.6,
      jsonLd: [
        crumbs(["רבני כשר כשר", "/rabbis"], [plain(r.name), p]),
        {
          "@context": "https://schema.org",
          "@type": "Person",
          name: plain(r.name),
          ...(r.title ? { jobTitle: r.title } : {}),
          ...(media(r.photo) ? { image: media(r.photo) } : {}),
          ...(r.bio ? { description: r.bio } : {}),
          worksFor: { "@id": abs("/#org") },
          url: abs(p),
        },
      ],
      body: section(r.name, r.title, (r.bio ? `<p>${esc(r.bio)}</p>` : "") + list((r.countries ?? []).map((c: string) => esc(c)))),
    });
  }

  pages.push({
    path: "/updates",
    title: "עדכוני כשרות",
    description: "הודעות רשמיות של ועד רבני אירופה: הענקת כשרות, חידוש תעודות, השעיה או הסרה של כשרות והודעות אזהרה לציבור.",
    priority: 0.7,
    jsonLd: [crumbs(["עדכוני כשרות", "/updates"])],
    body: section("עדכוני כשרות", "הודעות רשמיות של ועד רבני אירופה.", list(d.updates.map((u: Dict) => esc(`${u.date ?? ""} · ${u.text ?? ""}`)))),
  });

  pages.push({
    path: "/join",
    title: "הצטרפות להשגחה",
    description: "בעלי מסעדה או עסק מזון בחו״ל? הגישו בקשה להצטרפות למערך הכשרות של ועד רבני אירופה או לקבלת המלצה והופעה באתר כשר כשר.",
    priority: 0.5,
    body: section("הצטרפות להשגחה", "בעלי מסעדה? ועד רבני אירופה מזמין אתכם להגיש בקשה להצטרפות למערך הכשרות."),
  });

  const legal: [string, string][] = [
    ["/terms", "תקנון ותנאי שימוש"],
    ["/privacy", "מדיניות פרטיות"],
    ["/accessibility", "הצהרת נגישות"],
  ];
  for (const [p, t] of legal) pages.push({ path: p, title: t, description: `${t} · אתר כשר כשר של ועד רבני אירופה.`, priority: 0.2, body: section(t, "") });

  // Forms with no content of their own: keep out of search results.
  pages.push({ path: "/suggest", title: "הצעת מלון", description: DEFAULT_DESC, noindex: true, body: section("הצעת מלון או סופרמרקט", "") });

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

function render(template: string, page: PageMeta, opts: { abs: (p: string) => string; href: (p: string) => string; index: boolean }) {
  const fullTitle = page.path === "/" ? page.title : `${page.title} · ${SITE_NAME}`;
  const url = opts.abs(page.path);
  const robots = !opts.index || page.noindex ? "noindex, follow" : "index, follow, max-image-preview:large";
  const head = [
    `<title>${esc(fullTitle)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:site_name" content="${esc(SITE_NAME)}" />`,
    `<meta property="og:locale" content="${DEFAULT_LANG.locale}" />`,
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
  const nav = `<nav>${NAV.map(([p, t]) => `<a href="${esc(opts.href(p))}">${esc(t)}</a>`).join(" · ")}</nav>`;
  const body = page.body.replace(/href="(\/[^"]*)"/g, (_, p) => `href="${esc(opts.href(p))}"`);
  const snapshot = `<div id="root"><div style="opacity:0">${nav}<main>${body}</main></div></div>`;

  return template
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
      const pages = buildPages({ ...data, countryFaq: faqModule.countryFaq }, abs, media);
      for (const page of pages) {
        const file = page.path === "/" ? path.join(outDir, "index.html") : path.join(outDir, page.path, "index.html");
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, render(template, page, { abs, href, index }));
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
        `\n[seo] ${pages.length} pages, sitemap, robots, ${redirects.length} redirects · content: ${data.live ? "live (Supabase)" : "src/data"} · indexing: ${index ? `on (${origin})` : "off (preview, set SITE_URL to turn on)"}`,
      );
    },
  };
}
