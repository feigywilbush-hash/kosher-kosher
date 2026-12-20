import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ExternalLink, LocateFixed, Loader2, MapPin, Navigation, Search, ShoppingBasket, Utensils, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Destination } from "@/data/destinations";
import { BIZ_CATEGORIES, RESTAURANTS, bizCategory, type BizCategory } from "@/data/restaurants";
import { GENERAL_NOTE, PRODUCTS, PRODUCT_CATEGORIES, type Product } from "@/data/products";
import { SUPERMARKETS, type SupermarketChain } from "@/data/supermarkets";
import { ChainLogo } from "../products/ChainLogo";
import { BRANCHES } from "@/data/supermarket-branches";
import { TYPE_DOT, asset, type KType } from "../data";
import { SiteLink } from "../SiteLink";
import { RestaurantCard } from "../restaurants/RestaurantCard";
import { HOTELS } from "@/data/hotels";
import { HotelCard } from "../hotels/HotelCard";
import { ProductCard, productStores } from "../products/ProductCard";
import { citiesWithRestaurants, norm } from "./search";
import { StatIcon } from "./StatIcon";
import { countryPath } from "./paths";
import { countryFaq } from "./faq";
import { ALL_RABBIS } from "@/data/rabbis";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import { t, tf, T, lang, DEFAULT_LANG } from "@/i18n";

const TYPES: ("הכל" | KType)[] = ["הכל", "בשרי", "חלבי", "פרווה"];
const REST_STEP = 12;
const PROD_STEP = 12;
const NEAR_KM = 25;

function km(a: [number, number], b: [number, number]) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
type Branch = { key: string; name: string; chain: SupermarketChain; lat: number; lon: number; km: number };
const branchesNear = (at: [number, number], chains: SupermarketChain[], limit = 6): Branch[] =>
  BRANCHES.map(([id, name, lat, lon]) => ({ key: `${id}-${lat}-${lon}`, name, chain: chains.find((c) => c.id === id)!, lat, lon, km: km(at, [lat, lon]) }))
    .filter((b) => b.chain && b.km <= NEAR_KM)
    .sort((a, b) => a.km - b.km)
    .slice(0, limit);
const sellsAt = (p: Product, c: SupermarketChain) => productStores(p).includes(c.name);
const fmtKm = (n: number) => (n < 1 ? tf("{a} מ׳", { a: t(Math.round(n * 1000)) }) : tf("{a} ק״מ", { a: t(n.toFixed(1)) }));

function SectionHead({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div>
        <h2 id={id} className="m-0 font-display text-[clamp(46px,6vw,96px)] font-normal leading-[.92]">
          {t(title)}
        </h2>
      </div>
      {children}
    </div>
  );
}

function Empty({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mt-[clamp(24px,2.6vw,40px)] rounded-[24px] bg-paper px-[clamp(20px,3vw,44px)] py-[clamp(28px,3.4vw,52px)]", className)}>
      <div className="font-display text-[clamp(28px,2.6vw,40px)] leading-none">{t(title)}</div>
      <p className="mb-0 mt-3 max-w-[560px] text-base leading-[1.6] text-muted [text-wrap:pretty]">{children}</p>
    </div>
  );
}

const chip = (on: boolean) =>
  cn(
    "inline-flex h-11 flex-none cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border-none px-4 text-[15px] font-normal transition-colors duration-[250ms]",
    on ? "bg-ink text-white" : "bg-paper text-ink hover:bg-tint",
  );

export function CountryPage({ d, initialCity }: { d: Destination; initialCity?: string }) {
  const [params] = useSearchParams();
  const rests = useMemo(() => RESTAURANTS.filter((r) => r.country === d.name), [d]);
  const products = useMemo(() => PRODUCTS.filter((p) => p.country === d.name), [d]);
  const chains = useMemo(() => SUPERMARKETS.filter((c) => c.country === d.name), [d]);
  const cities = useMemo(() => citiesWithRestaurants(d.name), [d]);
  const cityOf = (city: string) => d.cities.find((c) => c.name === city || c.aliases.some((a) => norm(a) === norm(city)))?.name ?? city;

  // Area (city / region) picked in the hero filters the whole page.
  // Areas: towns with restaurants, then towns with supermarket branches nearby.
  const areas = useMemo(() => {
    const list = cities.map(([name, n]) => ({ name, n, at: d.cities.find((c) => c.name === name)?.at }));
    d.cities.forEach((c) => {
      if (c.at && !list.some((a) => a.name === c.name) && branchesNear(c.at, chains, 1).length) list.push({ name: c.name, n: 0, at: c.at });
    });
    return list;
  }, [d, cities, chains]);
  // The city comes from the address ("/world/th/bangkok"), or from an older "?city=" link.
  const cityParam = initialCity ?? params.get("city");
  // A town with nothing in it yet (from the search) shows the whole country.
  const [city, setCityState] = useState(() => (cityParam && areas.some((a) => a.name === cityParam) ? cityParam : "הכל"));
  const area = areas.find((a) => a.name === city);
  const setCity = (c: string) => {
    setCityState(c);
    setRLimit(REST_STEP);
    setGeo({ status: "idle" });
    // Straight to history: a router navigation would scroll the page back to the top.
    const url = new URL(window.location.href);
    url.searchParams.delete("city");
    const p = countryPath(d, c === "הכל" ? undefined : c);
    const [path, query] = p.split("?");
    url.pathname = import.meta.env.BASE_URL.replace(/\/$/, "") + path;
    if (query) url.search = "?" + query;
    window.history.replaceState(window.history.state, "", url);
  };
  const [rtype, setRtype] = useState<"הכל" | KType>("הכל");
  const [bcat, setBcat] = useState<"הכל" | BizCategory>("הכל");
  const [rLimit, setRLimit] = useState(REST_STEP);
  const areaRests = city === "הכל" ? rests : rests.filter((r) => cityOf(r.city) === city);
  const shownRests = areaRests
    .filter((r) => (rtype === "הכל" || r.type === rtype) && (bcat === "הכל" || bizCategory(r) === bcat))
    .sort((a, b) => Number(b.status === "פעיל") - Number(a.status === "פעיל") || Number(b.authority === "vaad") - Number(a.authority === "vaad"));

  // Hotels
  const hotels = useMemo(() => HOTELS.filter((h) => h.country === d.name), [d]);
  const areaHotels = city === "הכל" ? hotels : hotels.filter((h) => cityOf(h.city) === city);

  // Products
  const [pq, setPq] = useState("");
  const [cat, setCat] = useState("הכל");
  const [chainF, setChainF] = useState<string>("");
  const [pLimit, setPLimit] = useState(PROD_STEP);
  const cats = PRODUCT_CATEGORIES.filter((c) => products.some((p) => p.category === c));
  const q = norm(pq);
  const shownProducts = products.filter(
    (p) =>
      (cat === "הכל" || p.category === cat) &&
      (!chainF || sellsAt(p, chains.find((c) => c.id === chainF)!)) &&
      (!q || norm(`${p.name} ${p.brand} ${p.category} ${p.certification}`).includes(q) || p.barcodes.some((b) => b.includes(pq.trim()))),
  );
  const showChainProducts = (c: SupermarketChain) => {
    setChainF(c.id);
    setCat("הכל");
    setPq("");
    setPLimit(PROD_STEP);
    requestAnimationFrame(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  // Supermarkets: branches near the towns travellers go to, or near the visitor.
  const towns = d.cities.filter((c) => c.at && chains.length);
  const [townPick, setTown] = useState(() => towns.find((t) => cities.some(([c]) => c === t.name))?.name ?? towns[0]?.name ?? "");
  // A picked area with a known centre decides the town; otherwise the visitor picks one here.
  const town = area?.at ? area.name : townPick;
  const [geo, setGeo] = useState<{ status: "idle" | "locating" | "done" | "denied" | "error"; at?: [number, number] }>({ status: "idle" });
  const origin = geo.status === "done" ? geo.at : towns.find((t) => t.name === town)?.at;
  // Chains with a branch in the picked area (all chains when the area has no known centre).
  const areaChains = area?.at ? chains.filter((c) => branchesNear(area.at!, [c], 1).length) : chains;
  const near = origin ? branchesNear(origin, chains) : [];
  const locate = () => {
    if (!navigator.geolocation) return setGeo({ status: "error" });
    setGeo({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setGeo({ status: "done", at: [coords.latitude, coords.longitude] }),
      (err) => setGeo({ status: err.code === err.PERMISSION_DENIED ? "denied" : "error" }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    );
  };

  const stats = [
    { id: "restaurants" as const, label: "מסעדות", n: areaRests.length },
    { id: "products" as const, label: "מוצרים כשרים", n: products.length },
    { id: "supermarkets" as const, label: "רשתות סופר", n: areaChains.length },
  ];

  const soon = !rests.length && !products.length && !chains.length;
  const faq = useMemo(
    () => countryFaq({ country: d.name, rests, cities: cities.map(([c]) => c), products: products.length, chains: chains.map((c) => c.name), rabbis: ALL_RABBIS }, T),
    [d, rests, cities, products, chains],
  );

  return (
    <>
      {/* Hero */}
      <section data-screen-label="Country" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
        <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(32px,4vw,64px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
          <nav aria-label={t("פירורי לחם")} data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
            <SiteLink to="/" className="text-muted hover:text-blue">
              {t("דף הבית")}
            </SiteLink>
            <span aria-hidden="true">/</span>
            <SiteLink to="/world" className="text-muted hover:text-blue">
              {t("כשרות בעולם")}
            </SiteLink>
            <span aria-hidden="true">/</span>
            {city === "הכל" ? (
              <span aria-current="page" className="text-ink">
                {t(d.name)}
              </span>
            ) : (
              <>
                <SiteLink to={countryPath(d)} className="text-muted hover:text-blue">
                  {t(d.name)}
                </SiteLink>
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="text-ink">
                  {t(city)}
                </span>
              </>
            )}
          </nav>

          <div className="relative -mx-[calc(20px-2.5vw)] mt-[clamp(24px,3vw,44px)] overflow-hidden rounded-[28px] bg-ink text-white cmp:mx-0">
            <div data-map className="absolute inset-0">
              {d.img ? <img src={asset(d.img)} alt={tf("נוף ב{a}", { a: t(d.name), in: T.at(d.name) })} className="h-full w-full object-cover" /> : <div className="h-full w-full bg-deep" />}
            </div>
            <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgba(12,23,51,.92)_0,rgba(12,23,51,.35)_55%,rgba(12,23,51,.15)_100%)]" />
            <div className="relative flex min-h-[clamp(340px,38vw,560px)] flex-col justify-end gap-6 p-[clamp(20px,3.4vw,56px)]">
              <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
                <h1 className="m-0 font-display text-[clamp(72px,12vw,210px)] font-normal leading-[.84]">
                  <span className="block overflow-hidden pb-[.06em]">
                    <span data-line className="block">
                      {/* Read by Google and screen readers: the page's subject in words, the design shows only the name. */}
                      <span className="sr-only">{city === "הכל" ? (lang === DEFAULT_LANG ? "כשרות ב" : tf("כשרות ב{a}", { a: t(d.name), in: T.at(d.name) }).replace(new RegExp(`${t(d.name)}$`), "")) : tf("מסעדות כשרות ב{a}, ", { a: t(city), in: T.at(city) })}</span>
                      {t(d.name)}
                    </span>
                  </span>
                </h1>
              </div>
              <p data-hero-in="150" className="m-0 max-w-[560px] text-[clamp(16px,1.25vw,19px)] leading-[1.6] text-mist [text-wrap:pretty]">
                {rests.length || products.length
                  ? tf("כל מה שכשר ב{a} במקום אחד: מסעדות בפיקוח ובהמלצה, מוצרים מאושרים לסופר, והרשתות שבהן קונים אותם.", { a: t(city === "הכל" ? d.name : city), in: T.at(city === "הכל" ? d.name : city) })
                  : t(d.blurb)}
              </p>
              {areas.length > 1 && (
                <div data-hero-in="180">
                  <div className="mb-2.5 flex items-center gap-2 text-[14px] text-mist">
                    <MapPin size={16} aria-hidden="true" className="text-accent" />
                    {t("בחרו עיר או אזור")}
                  </div>
                  <div role="group" aria-label={tf("בחירת אזור ב{a}", { a: t(d.name), in: T.at(d.name) })} className="-mx-[clamp(20px,3.4vw,56px)] flex gap-2 overflow-x-auto px-[clamp(20px,3.4vw,56px)] pb-1 cmp:mx-0 cmp:flex-wrap cmp:px-0">
                    {[{ name: "הכל", n: rests.length }, ...areas].map(({ name, n }) => {
                      const on = city === name;
                      return (
                        <button
                          key={name}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setCity(name)}
                          className={cn(
                            "inline-flex h-11 flex-none cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border-none px-4 text-[15px] backdrop-blur transition-colors duration-[250ms]",
                            on ? "bg-white text-ink" : "bg-white/15 text-white hover:bg-white/25",
                          )}
                        >
                          {name === "הכל" ? tf("כל {a}", { a: t(d.name) }) : t(name)}
                          {n > 0 && <span className={cn("font-mono text-[12px]", on ? "text-muted" : "text-white/60")}>{n}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section switcher with counts */}
          {!soon && (
          <nav aria-label={tf("מה יש ב{a}", { a: t(d.name), in: T.at(d.name) })} data-hero-in="200" className="-mx-[calc(20px-2.5vw)] mt-4 grid grid-cols-1 gap-2 cmp:mx-0 cmp:grid-cols-3 cmp:gap-3">
            {stats.map(({ id, label, n }) => (
              <a
                key={id}
                href={`#${id}`}
                className="group flex items-center justify-between gap-3 rounded-[20px] bg-paper px-[clamp(16px,1.6vw,24px)] py-3 text-ink transition-colors duration-[250ms] hover:bg-ink hover:text-white cmp:py-[clamp(12px,1.4vw,20px)]"
              >
                <span className="flex items-center gap-3 text-[17px] cmp:gap-3.5">
                  <StatIcon kind={id} />
                  {t(label)}
                </span>
                <span className="font-display text-[clamp(30px,3vw,46px)] leading-none">{n}</span>
              </a>
            ))}
          </nav>
          )}

          {d.group && (
            <a
              href={d.group.url}
              target="_blank"
              rel="noopener noreferrer"
              data-hero-in="220"
              className="group -mx-[calc(20px-2.5vw)] mt-2 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[20px] bg-[#E7F8EE] px-[clamp(16px,1.6vw,24px)] py-4 text-ink transition-colors duration-[250ms] hover:bg-[#D4F2E0] hover:text-ink cmp:mx-0 cmp:mt-3 cmp:flex-nowrap"
            >
              <span aria-hidden="true" className="grid h-12 w-12 flex-none place-items-center rounded-full bg-[#25D366] text-white">
                <WhatsAppIcon size={26} />
              </span>
              <span className="flex min-w-0 flex-1 basis-[200px] flex-col gap-0.5">
                <span className="text-[17px] font-bold leading-tight">{t(d.group.name)}</span>
                <span className="text-[15px] leading-snug text-muted">{tf("קבוצת וואטסאפ לעדכוני כשרות ב{a}", { a: t(d.name), in: T.at(d.name) })}</span>
              </span>
              <span className="inline-flex h-11 w-full flex-none items-center justify-center gap-2 rounded-full bg-[#075E54] cmp:w-auto px-5 text-[15px] font-bold text-white transition-transform duration-[250ms] group-hover:-translate-y-px">
                {t("הצטרפות לקבוצה")} <span aria-hidden="true">{t("←")}</span>
              </span>
              <span className="sr-only">{t("(נפתח בחלון חדש)")}</span>
            </a>
          )}
        </div>
      </section>

      {soon ? (
        <section aria-labelledby="h-soon" className="bg-white cmp:mx-[2.5vw] cmp:mt-6 cmp:rounded-[32px]">
          <div className="px-[clamp(20px,4.6vw,80px)] py-[clamp(40px,5vw,88px)]">
            <h2 id="h-soon" className="m-0 font-display text-[clamp(46px,6vw,96px)] font-normal leading-[.92]">
              {t("המדריך")} <span className="text-blue">{t("בהכנה")}</span>
            </h2>
            <p className="mb-0 mt-5 max-w-[620px] text-[clamp(16px,1.2vw,19px)] leading-[1.6] text-muted [text-wrap:pretty]">
              {t("עוד אין לנו ב")}{t(d.name)} {t("מסעדות, מוצרים או סופרים ברשימה. עד שהמדריך יהיה מוכן, יש שלוש דרכים להיעזר:")}
            </p>
            <div className="-mx-[calc(20px-2.5vw)] mt-[clamp(24px,2.6vw,40px)] grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-[clamp(14px,1.6vw,24px)] cmp:mx-0">
              {[
                { icon: Utensils, t: "שאלה לרב", s: tf("איפה אוכלים כשר ב{a}, ומה מותר לקנות בסופר. התשובה נשלחת אישית.", { a: t(d.name), in: T.at(d.name) }), to: "/qa", cta: "שליחת שאלה" },
                { icon: MapPin, t: "מכירים מסעדה?", s: tf("ספרו לנו על מקום כשר ב{a} ונבדוק את ההשגחה שלו.", { a: t(d.name), in: T.at(d.name) }), to: "/join", cta: "הוספת מסעדה" },
                { icon: ShoppingBasket, t: "מצאתם מוצר?", s: "שלחו צילום של האריזה והרכיבים, ונבדוק אם אפשר להוסיף אותו לרשימה.", to: "/products#submit-product", cta: "שליחת מוצר" },
              ].map(({ icon: Icon, t: title, s: sub, to, cta }) => (
                <SiteLink key={title} to={to} className="group flex flex-col rounded-[24px] bg-paper p-[clamp(20px,2.2vw,30px)] text-ink transition-colors duration-[250ms] hover:bg-ink hover:text-white">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-blue">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="mt-5 font-display text-[clamp(30px,2.6vw,40px)] leading-none">{t(title)}</span>
                  <span className="mt-3 flex-1 text-[15px] leading-[1.6] text-muted group-hover:text-mist">{t(sub)}</span>
                  <span className="mt-5 inline-flex items-center gap-2 text-[15px]">
                    {t(cta)} <span aria-hidden="true">{t("←")}</span>
                  </span>
                </SiteLink>
              ))}
            </div>
          </div>
        </section>
      ) : (
      <>
      {/* Restaurants */}
      <section id="restaurants" aria-labelledby="h-restaurants" className="scroll-mt-[90px] bg-white cmp:mx-[2.5vw] cmp:mt-6 cmp:rounded-[32px]">
        <div className="px-[clamp(20px,4.6vw,80px)] py-[clamp(40px,5vw,88px)]">
          <SectionHead id="h-restaurants" title={city === "הכל" ? t("מסעדות כשרות") : tf("מסעדות ב{a}", { a: t(city), in: T.at(city) })} />

          {areaRests.length > 0 ? (
            <>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div role="group" aria-label={t("סינון לפי סוג עסק")} className="-mx-[calc(20px-2.5vw)] flex gap-2 overflow-x-auto px-[calc(20px-2.5vw)] pb-1 cmp:mx-0 cmp:flex-wrap cmp:px-0">
                  {[{ id: "הכל" as const, label: "הכל" }, ...BIZ_CATEGORIES].map(({ id, label }) => {
                    const n = id === "הכל" ? areaRests.length : areaRests.filter((r) => bizCategory(r) === id).length;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={bcat === id}
                        onClick={() => {
                          setBcat(id);
                          setRLimit(REST_STEP);
                        }}
                        className={chip(bcat === id)}
                      >
                        {t(label)}
                        <span className={cn("font-mono text-[12px]", bcat === id ? "text-white/60" : "text-muted")}>{n}</span>
                      </button>
                    );
                  })}
                </div>
                <div role="group" aria-label={t("סינון לפי סוג")} className="flex gap-1 rounded-full bg-paper p-1">
                  {TYPES.map((x) => (
                    <button
                      key={x}
                      type="button"
                      aria-pressed={rtype === x}
                      onClick={() => {
                        setRtype(x);
                        setRLimit(REST_STEP);
                      }}
                      className={cn(
                        "flex h-11 cursor-pointer items-center gap-2 rounded-full border-none px-3.5 text-[15px] transition-all duration-[250ms]",
                        rtype === x ? "bg-ink text-white" : "bg-transparent text-muted hover:text-ink",
                      )}
                    >
                      <span className={cn("h-2 w-2 rounded-full", x === "הכל" ? (rtype === x ? "bg-white" : "bg-ink") : TYPE_DOT[x])} />
                      {t(x)}
                    </button>
                  ))}
                </div>
              </div>
              {shownRests.length ? (
                <div className="-mx-[calc(20px-2.5vw)] mt-[clamp(20px,2.4vw,36px)] grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-[clamp(14px,1.6vw,24px)] cmp:mx-0 dsk:grid-cols-4">
                  {shownRests.slice(0, rLimit).map((r) => (
                    <RestaurantCard key={r.id} r={r} />
                  ))}
                </div>
              ) : (
                <Empty title={t("אין מסעדות בסינון הזה")}>{t("נסו סוג אחר, או בחרו אזור אחר למעלה.")}</Empty>
              )}
              {shownRests.length > rLimit && (
                <div className="mt-[clamp(28px,3vw,48px)] flex justify-center">
                  <button type="button" onClick={() => setRLimit((l) => l + REST_STEP)} className="inline-flex h-[52px] cursor-pointer items-center gap-2.5 rounded-full border-none bg-ink px-[26px] text-base text-white hover:bg-blue">
                    {t("הצגת עוד מסעדות")} <span className="font-mono text-[13px] text-white/60">{shownRests.length - rLimit}</span>
                  </button>
                </div>
              )}
            </>
          ) : rests.length > 0 ? (
            <Empty title={tf("עוד אין מסעדות ב{a} ברשימה", { a: t(city), in: T.at(city) })}>
              {t("יש מסעדות במקומות אחרים ב")}{t(d.name)}.{" "}
              <button type="button" onClick={() => setCity("הכל")} className="cursor-pointer border-none bg-transparent p-0 text-base text-blue underline underline-offset-4">
                {t("להצגת כל")} {t(d.name)}
              </button>
            </Empty>
          ) : (
            <Empty title={tf("עוד אין מסעדות ב{a} ברשימה", { a: t(d.name), in: T.at(d.name) })}>
              {t("המדריך ל")}{t(d.name)} {t("בהכנה. נוסעים לשם?")} <SiteLink to="/qa" className="text-blue underline underline-offset-4">{t("שלחו שאלה לרב")}</SiteLink> {t("ונבדוק עבורכם מה כשר ביעד, או")}{" "}
              <SiteLink to="/join" className="text-blue underline underline-offset-4">{t("ספרו לנו על מסעדה")}</SiteLink>.
            </Empty>
          )}
        </div>
      </section>

      {/* Hotels */}
      <section id="hotels" aria-labelledby="h-hotels" className="scroll-mt-[90px] bg-white cmp:mx-[2.5vw] cmp:mt-6 cmp:rounded-[32px]">
        <div className="px-[clamp(20px,4.6vw,80px)] py-[clamp(40px,5vw,88px)]">
          <SectionHead id="h-hotels" title={city === "הכל" ? t("מלונות כשרים") : tf("מלונות ב{a}", { a: t(city), in: T.at(city) })} />
          {areaHotels.length > 0 ? (
            <div className="-mx-[calc(20px-2.5vw)] mt-[clamp(20px,2.4vw,36px)] grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-[clamp(14px,1.6vw,24px)] cmp:mx-0 dsk:grid-cols-4">
              {areaHotels.map((h) => (
                <HotelCard key={h.id} h={h} />
              ))}
            </div>
          ) : null}
          {areaHotels.length > 0 ? (
            <p className="mb-0 mt-6 text-[15px] text-muted">
              {t("מכירים מלון כשר שלא ברשימה?")}{" "}
              <SiteLink to="/suggest?type=hotel" className="text-blue underline underline-offset-4">{t("ספרו לנו")}</SiteLink>
            </p>
          ) : (
            <Empty title={tf("עוד אין מלונות כשרים ב{a} ברשימה", { a: t(city === "הכל" ? d.name : city), in: T.at(city === "הכל" ? d.name : city) })}>
              {t("אנחנו מוסיפים מלונות עם מטבח כשר בפיקוח. מכירים מלון כזה?")}{" "}
              <SiteLink to="/suggest?type=hotel" className="text-blue underline underline-offset-4">{t("ספרו לנו")}</SiteLink>{t(", או")}{" "}
              <SiteLink to="/qa" className="text-blue underline underline-offset-4">{t("שאלו את הרב")}</SiteLink> {t("לפני ההזמנה.")}
            </Empty>
          )}
        </div>
      </section>

      {/* Products */}
      <section id="products" aria-labelledby="h-products" className="scroll-mt-[90px] bg-white cmp:mx-[2.5vw] cmp:mt-6 cmp:rounded-[32px] cmp:bg-paper">
        <div className="px-[clamp(20px,4.6vw,80px)] py-[clamp(40px,5vw,88px)]">
          <SectionHead id="h-products" title={t("מוצרים כשרים")}>
            {products.length > 0 && (
              <div className="relative w-full cmp:w-[min(100%,380px)]">
                <label htmlFor="country-pq" className="sr-only">
                  {t("חיפוש מוצר")}
                </label>
                <Search size={20} aria-hidden="true" className="pointer-events-none absolute start-5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="country-pq"
                  type="search"
                  value={pq}
                  onChange={(e) => {
                    setPq(e.target.value);
                    setPLimit(PROD_STEP);
                  }}
                  placeholder={t("שם מוצר, מותג או ברקוד")}
                  autoComplete="off"
                  className="h-14 w-full rounded-full border-[1.5px] border-transparent bg-paper pe-12 ps-[52px] text-[17px] text-ink outline-none focus:border-blue cmp:bg-white [&::-webkit-search-cancel-button]:hidden"
                />
                {pq && (
                  <button type="button" onClick={() => setPq("")} aria-label={t("ניקוי החיפוש")} className="absolute end-3 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-none bg-paper text-ink hover:bg-ink hover:text-white">
                    <X size={16} />
                  </button>
                )}
              </div>
            )}
          </SectionHead>

          {products.length > 0 ? (
            <>
              {city !== "הכל" && <p className="mb-0 mt-5 text-[15px] text-muted">{t("המוצרים ברשימה נמכרים בכל")} {t(d.name)}{t(", וגם ב")}{t(city)}.</p>}
              {GENERAL_NOTE[d.name] && <p className="mb-0 mt-5 max-w-[720px] rounded-[16px] bg-tint px-4 py-3 text-[15px] leading-[1.6] text-ink">{t(GENERAL_NOTE[d.name])}</p>}
              <div role="group" aria-label={t("סינון לפי קטגוריה")} className="-mx-[calc(20px-2.5vw)] mt-5 flex gap-2 overflow-x-auto px-[calc(20px-2.5vw)] pb-1 cmp:mx-0 cmp:flex-wrap cmp:px-0">
                {chainF && (
                  <button type="button" onClick={() => setChainF("")} className="inline-flex h-11 flex-none cursor-pointer items-center gap-2 rounded-full border-none bg-blue px-4 text-[15px] text-white">
                    {t("נמכר ב־")}{t(chains.find((c) => c.id === chainF)?.name)} <X size={15} aria-label={t("הסרה")} />
                  </button>
                )}
                {["הכל", ...cats].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={cat === c}
                    onClick={() => {
                      setCat(c);
                      setPLimit(PROD_STEP);
                    }}
                    className={cn(chip(cat === c), cat !== c && "cmp:bg-white")}
                  >
                    {c === "הכל" ? t("כל המוצרים") : t(c)}
                  </button>
                ))}
              </div>
              {shownProducts.length ? (
                <div className="-mx-[calc(20px-2.5vw)] mt-[clamp(20px,2.4vw,36px)] grid grid-cols-1 gap-[clamp(10px,1.4vw,22px)] cmp:mx-0 cmp:grid-cols-2 dsk:grid-cols-3">
                  {shownProducts.slice(0, pLimit).map((p) => (
                    <ProductCard key={p.id} p={p} />
                  ))}
                </div>
              ) : (
                <Empty title={t("לא מצאנו מוצר כזה")} className="cmp:bg-white">
                  {t("לא כל מוצר מופיע ברשימה.")} <SiteLink to="/products#submit-product" className="text-blue underline underline-offset-4">{t("שלחו לנו את המוצר")}</SiteLink> {t("ונבדוק אותו.")}
                </Empty>
              )}
              <div className="mt-[clamp(28px,3vw,48px)] flex flex-wrap items-center justify-center gap-3">
                {shownProducts.length > pLimit && (
                  <button type="button" onClick={() => setPLimit((l) => l + PROD_STEP * 2)} className="inline-flex h-[52px] cursor-pointer items-center gap-2.5 rounded-full border-none bg-ink px-[26px] text-base text-white hover:bg-blue">
                    {t("הצגת עוד מוצרים")} <span className="font-mono text-[13px] text-white/60">{shownProducts.length - pLimit}</span>
                  </button>
                )}
                <SiteLink to="/products" className="inline-flex h-[52px] items-center gap-2 rounded-full border-[1.5px] border-ink px-[22px] text-base text-ink hover:bg-ink hover:text-white">
                  {t("סריקת ברקוד ומאגר המוצרים")} <span aria-hidden="true">{t("←")}</span>
                </SiteLink>
              </div>
            </>
          ) : (
            <Empty title={tf("עוד אין רשימת מוצרים ל{a}", { a: t(d.name) })}>
              {t("אנחנו בונים את הרשימה. מצאתם מוצר עם הכשר ב")}{t(d.name)}?{" "}
              <SiteLink to="/products#submit-product" className="text-blue underline underline-offset-4">{t("שלחו לנו צילום")}</SiteLink> {t("ונבדוק אותו.")}
            </Empty>
          )}
        </div>
      </section>

      {/* Supermarkets */}
      <section id="supermarkets" aria-labelledby="h-supermarkets" className="scroll-mt-[90px] bg-white cmp:mx-[2.5vw] cmp:mt-6 cmp:rounded-[32px]">
        <div className="px-[clamp(20px,4.6vw,80px)] py-[clamp(40px,5vw,88px)]">
          <SectionHead id="h-supermarkets" title={t("איפה קונים?")} />
          {chains.length > 0 ? (
            <>
              <p className="mb-0 mt-5 max-w-[620px] text-[clamp(16px,1.2vw,19px)] leading-[1.6] text-muted [text-wrap:pretty]">
                {area?.at
                  ? areaChains.length
                    ? tf("רשתות הסופר עם סניפים ב{a} ובסביבה, שבהן נמכרים מוצרים מהרשימה הכשרה.", { a: t(city), in: T.at(city) })
                    : tf("לא מצאנו סניפים של הרשתות ב{a}. אפשר ללחוץ \"קרוב אליי\" או לבחור את כל {b} למעלה.", { a: t(city), in: T.at(city), b: t(d.name) })
                  : tf("רשתות הסופר ב{a} שבהן נמכרים מוצרים מהרשימה הכשרה. בחרו עיר כדי לראות את הסניפים הקרובים.", { a: t(d.name), in: T.at(d.name) })}
              </p>
              <div className="mt-[clamp(20px,2.4vw,36px)] grid gap-[clamp(14px,1.6vw,24px)] dsk:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                {/* Chains */}
                <div className="grid content-start gap-[clamp(14px,1.6vw,24px)]">
                  {areaChains.map((c) => {
                    const n = products.filter((p) => sellsAt(p, c)).length;
                    const total = BRANCHES.filter(([id]) => id === c.id).length;
                    return (
                      <article key={c.id} className="rounded-[24px] bg-paper p-[clamp(20px,2.2vw,30px)]">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <ChainLogo chain={c} className="mb-4" />
                            <h3 className="m-0 font-display text-[clamp(36px,3vw,48px)] font-normal leading-none text-right" dir="ltr">
                              {t(c.name)}
                            </h3>
                            <div className="mt-2 text-[14px] text-muted">{total} {t("סניפים ב")}{t(d.name)}</div>
                          </div>
                          {c.website && (
                            <a href={c.website} target="_blank" rel="noopener noreferrer" aria-label={tf("האתר של {a}", { a: t(c.name) })} className="grid h-11 w-11 flex-none place-items-center rounded-full bg-white text-ink hover:bg-ink hover:text-white">
                              <ExternalLink size={18} aria-hidden="true" />
                            </a>
                          )}
                        </div>
                        <p className="mb-0 mt-3 text-[15px] leading-[1.6] text-muted">{t(c.description)}</p>
                        {n > 0 && (
                          <button
                            type="button"
                            onClick={() => showChainProducts(c)}
                            className="mt-4 inline-flex cursor-pointer items-center gap-2 border-none bg-transparent p-0 text-[15px] text-ink hover:text-blue [&>span]:transition-transform hover:[&>span]:-translate-x-1 ltr:hover:[&>span]:translate-x-1"
                          >
                            {n} {t("מוצרים מהרשימה מצוינים ברשת")} <span aria-hidden="true">{t("←")}</span>
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>

                {/* Branches near a town / near me */}
                <div className="self-start rounded-[24px] bg-ink p-[clamp(18px,2.2vw,32px)] text-paper">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[15px] text-mist">
                      <MapPin size={18} aria-hidden="true" className="text-accent" />
                      {geo.status === "done" ? t("סניפים קרובים אליך") : tf("סניפים ליד {a}", { a: t(town) })}
                    </div>
                    <button
                      type="button"
                      onClick={locate}
                      disabled={geo.status === "locating"}
                      className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-paper/40 bg-transparent px-4 text-[15px] text-paper hover:bg-paper hover:text-ink disabled:cursor-wait"
                    >
                      {geo.status === "locating" ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <LocateFixed size={17} aria-hidden="true" />}
                      {t("קרוב אליי")}
                    </button>
                  </div>
                  {towns.length > 0 && !area?.at && (
                    <div role="group" aria-label={t("בחירת עיר")} className="mt-4 flex flex-wrap gap-2">
                      {towns.map((tw) => {
                        const on = geo.status !== "done" && town === tw.name;
                        return (
                          <button
                            key={tw.name}
                            type="button"
                            aria-pressed={on}
                            onClick={() => {
                              setTown(t.name);
                              setGeo({ status: "idle" });
                            }}
                            className={cn(
                              "h-9 cursor-pointer rounded-full border-none px-3.5 text-[14px] transition-colors",
                              on ? "bg-accent text-white" : "bg-white/10 text-paper hover:bg-white/20",
                            )}
                          >
                            {t(t.name)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div aria-live="polite" className="mt-5">
                    {geo.status === "denied" && <p className="m-0 text-[15px] leading-[1.6] text-mist">{t("לא קיבלנו הרשאה למיקום. אפשר לאשר מיקום בהגדרות הדפדפן, או לבחור עיר.")}</p>}
                    {geo.status === "error" && <p className="m-0 text-[15px] leading-[1.6] text-mist">{t("לא הצלחנו לאתר מיקום כרגע. בחרו עיר מהרשימה.")}</p>}
                    {(geo.status === "idle" || geo.status === "done") &&
                      (near.length ? (
                        <ul className="m-0 grid list-none gap-2 p-0 cmp:grid-cols-2">
                          {near.map((b) => (
                            <li key={b.key}>
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lon}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between gap-3 rounded-[16px] bg-white/[.07] px-4 py-3 text-paper transition-colors hover:bg-white hover:text-ink"
                              >
                                <span className="truncate font-bold" dir="auto">
                                  {t(b.name)}
                                </span>
                                <span className="flex flex-none items-center gap-2 text-sm tabular-nums">
                                  {fmtKm(b.km)}
                                  <Navigation size={15} aria-hidden="true" />
                                </span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="m-0 text-[15px] leading-[1.6] text-mist">
                          {t("לא מצאנו סניפים של הרשתות ברדיוס")} {t(NEAR_KM)} {t("ק״מ. אפשר לחפש במפה:")}{" "}
                          {chains.map((c, i) => (
                            <span key={c.id}>
                              {i > 0 && " · "}
                              <a href={`https://www.google.com/maps/search/${encodeURIComponent(`${c.name} ${d.en}`)}`} target="_blank" rel="noopener noreferrer" className="text-sky underline underline-offset-4">
                                {t(c.name)}
                              </a>
                            </span>
                          ))}
                        </p>
                      ))}
                  </div>
                  <p className="mb-0 mt-4 text-xs text-mist/70">{t("מיקומי הסניפים: © OpenStreetMap contributors. כדאי לוודא שעות פתיחה לפני שיוצאים.")}</p>
                </div>
              </div>
            </>
          ) : (
            <Empty title={tf("עוד אין רשימת סופרים ל{a}", { a: t(d.name) })}>
              {t("כשתהיה רשימת מוצרים מאושרים ל")}{t(d.name)}{t(", נציין כאן גם באילו רשתות קונים אותם. בינתיים אפשר")}{" "}
              <SiteLink to="/qa" className="text-blue underline underline-offset-4">{t("לשאול את הרב")}</SiteLink>.
            </Empty>
          )}
        </div>
      </section>

      {/* Frequently asked: direct answers for travellers, Google and AI assistants */}
      {faq.length > 0 && (
        <section id="faq" aria-labelledby="h-faq" className="scroll-mt-[90px] bg-white cmp:mx-[2.5vw] cmp:mt-6 cmp:rounded-[32px]">
          <div className="px-[clamp(20px,4.6vw,80px)] py-[clamp(40px,5vw,88px)]">
            <SectionHead id="h-faq" title={t("שאלות נפוצות")} />
            <div className="mt-[clamp(20px,2.4vw,36px)] grid gap-3">
              {faq.map((f) => (
                <details key={f.q} className="group rounded-[24px] bg-paper px-[clamp(20px,2.4vw,32px)] py-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                    <h3 className="m-0 text-[clamp(18px,1.4vw,22px)] font-medium leading-[1.4]">{t(f.q)}</h3>
                    <span aria-hidden="true" className="grid h-9 w-9 flex-none place-items-center rounded-full bg-white text-xl leading-none transition-transform duration-300 group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mb-0 mt-3 max-w-[760px] text-base leading-[1.7] text-muted [text-wrap:pretty]">{t(f.a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      </>
      )}

    </>
  );
}
