import { SiteLink } from "../SiteLink";
import { useMemo, useState } from "react";
import { ChainLogo } from "./ChainLogo";
import { ExternalLink, LocateFixed, Loader2, MapPin, Navigation } from "lucide-react";
import { cn } from "@/lib/utils";
import { SUPERMARKETS, type SupermarketChain } from "@/data/supermarkets";
import { PRODUCTS } from "@/data/products";
import { BRANCHES } from "@/data/supermarket-branches";
import { FilterSelect } from "../restaurants/FilterSelect";
import { t, tf } from "@/i18n";

const ALL = "הכל";
const COUNTRIES = [...new Set(SUPERMARKETS.map((s) => s.country))];
const RADIUS_KM = 25;

type Branch = { id: string; name: string; chain: SupermarketChain; lat: number; lon: number; km: number; address?: string };
type GeoState = { status: "idle" | "locating" | "loading" | "done" | "denied" | "error" | "timeout"; branches: Branch[]; closest?: Branch[] };

const productCount = (c: SupermarketChain) => PRODUCTS.filter((p) => p.notes.some((n) => n.includes(c.productKeyword))).length;

function km(a: [number, number], b: [number, number]) {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b[0] - a[0]);
  const dLon = r(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Nearest branches of the listed chains, from the bundled branch list (no server call). */
function nearest(lat: number, lon: number, radius = RADIUS_KM, n = 12): Branch[] {
  return BRANCHES.map(([chainId, name, bLat, bLon, city]) => {
    const chain = SUPERMARKETS.find((c) => c.id === chainId)!;
    return { id: `${chainId}-${bLat}-${bLon}`, name, chain, lat: bLat, lon: bLon, km: km([lat, lon], [bLat, bLon]), address: city || undefined };
  })
    .filter((b) => b.chain && b.km <= radius)
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}

export function Supermarkets({ onShowProducts }: { onShowProducts: (keyword: string) => void }) {
  const [country, setCountry] = useState(ALL);
  const [geo, setGeo] = useState<GeoState>({ status: "idle", branches: [] });
  const chains = useMemo(() => SUPERMARKETS.filter((c) => country === ALL || c.country === country), [country]);

  const locate = () => {
    if (!navigator.geolocation) return setGeo({ status: "error", branches: [] });
    setGeo({ status: "locating", branches: [] });
    // Phones can sit on the permission prompt (or with location services off) without ever answering; don't spin forever.
    let settled = false;
    const guard = window.setTimeout(() => !settled && ((settled = true), setGeo({ status: "timeout", branches: [] })), 20000);
    const finish = (s: GeoState) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(guard);
      setGeo(s);
    };
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const near = nearest(coords.latitude, coords.longitude);
        // Nothing close by: still show the closest branches anywhere, with their distance.
        finish({ status: "done", branches: near, closest: near.length ? undefined : nearest(coords.latitude, coords.longitude, Infinity, 3) });
      },
      (err) => finish({ status: err.code === err.PERMISSION_DENIED ? "denied" : err.code === err.TIMEOUT ? "timeout" : "error", branches: [] }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    );
  };
  const busy = geo.status === "locating" || geo.status === "loading";

  return (
    <section id="supermarkets" data-screen-label="Supermarkets" className="scroll-mt-[90px] bg-white cmp:mx-[2.5vw] cmp:mt-6 cmp:rounded-[32px] cmp:bg-paper">
      <div className="px-[clamp(20px,4.6vw,80px)] py-[clamp(48px,6vw,96px)]">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <div data-reveal="0">
            <h2 className="m-0 font-display text-[clamp(52px,7.4vw,128px)] font-normal leading-[.92]">
              {t("איפה")} <span className="text-blue">{t("קונים?")}</span>
            </h2>
            <p className="mb-0 mt-5 max-w-[520px] text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">{t("רשתות הסופרמרקטים שבהן אפשר למצוא מוצרים מהרשימה הכשרה. סננו לפי מדינה, או מצאו את הסניף הקרוב אליכם.")}</p>
          </div>
          <div data-reveal="100" className="flex w-full flex-wrap gap-3 cmp:w-auto">
            <FilterSelect
              label={t("מדינה:")}
              value={country}
              onChange={setCountry}
              outlined
              options={[ALL, ...COUNTRIES].map((c) => ({ value: c, label: c === ALL ? "כל המדינות" : c, count: SUPERMARKETS.filter((s) => c === ALL || s.country === c).length }))}
              className="min-w-[200px] flex-1 cmp:flex-none"
            />
            <button
              type="button"
              onClick={locate}
              disabled={busy}
              className="inline-flex h-14 flex-1 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-full border-none bg-ink px-6 text-base text-white transition-colors duration-[250ms] hover:bg-blue disabled:cursor-wait disabled:opacity-80 cmp:flex-none"
            >
              {busy ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : <LocateFixed size={20} strokeWidth={2} aria-hidden="true" />}
              {geo.status === "locating" ? t("מאתרים מיקום…") : geo.status === "loading" ? t("מחפשים סניפים…") : t("סניפים קרובים אליי")}
            </button>
          </div>
        </div>

        {/* Nearby branches (after location) */}
        {geo.status !== "idle" && !busy && (
          <div aria-live="polite" className="mt-[clamp(28px,3vw,44px)] rounded-[24px] bg-white p-[clamp(16px,2vw,28px)] cmp:shadow-[0_24px_50px_-30px_rgba(12,23,51,.35)]">
            {geo.status === "done" && geo.branches.length > 0 && (
              <>
                <div className="mb-4 flex items-center gap-2 text-[15px] text-muted">
                  <MapPin size={18} aria-hidden="true" className="text-accent" />
                  {t("הסניפים הקרובים אליך (עד")} {t(RADIUS_KM)} {t("ק״מ)")}
                </div>
                <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 cmp:grid-cols-2 dsk:grid-cols-3">
                  {geo.branches.map((b) => (
                    <li key={b.id}>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lon}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex h-full items-center justify-between gap-3 rounded-[18px] bg-paper px-4 py-3.5 text-ink transition-colors duration-[250ms] hover:bg-ink hover:text-white"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-bold" dir="auto">
                            {t(b.name)}
                          </span>
                          <span className="block truncate text-sm text-muted group-hover:text-mist" dir="auto">
                            {b.address ?? b.chain.country}
                          </span>
                        </span>
                        <span className="flex flex-none items-center gap-2 font-body tabular-nums text-sm">
                          {b.km < 1 ? tf("{a} מ׳", { a: t(Math.round(b.km * 1000)) }) : tf("{a} ק״מ", { a: t(b.km.toFixed(1)) })}
                          <Navigation size={16} aria-hidden="true" />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="mb-0 mt-3 text-xs text-muted">{t("מיקומי הסניפים: © OpenStreetMap contributors. כדאי לוודא שעות פתיחה לפני שיוצאים.")}</p>
              </>
            )}
            {geo.status === "done" && geo.branches.length === 0 && (
              <>
                <p className="m-0 text-base leading-[1.6] text-muted">
                  {t("אין סניפים של הרשתות ברשימה ברדיוס")} {t(RADIUS_KM)} {t("ק״מ ממך.")}
                  {geo.closest?.[0] && <> {t("הסניף הקרוב ביותר נמצא ב")}{t(geo.closest[0].chain.country)}{t(", במרחק")} {Math.round(geo.closest[0].km).toLocaleString("he-IL")} {t("ק״מ.")}</>}
                </p>
                {geo.closest && geo.closest.length > 0 && (
                  <ul className="m-0 mt-4 grid list-none grid-cols-1 gap-2 p-0 cmp:grid-cols-3">
                    {geo.closest.map((b) => (
                      <li key={b.id}>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lon}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-full items-center justify-between gap-3 rounded-[18px] bg-paper px-4 py-3.5 text-ink hover:bg-ink hover:text-white"
                        >
                          <span className="min-w-0 truncate font-bold" dir="auto">
                            {t(b.name)}
                          </span>
                          <span className="flex-none text-sm tabular-nums">{Math.round(b.km).toLocaleString("he-IL")} {t("ק״מ")}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
            {geo.status === "denied" && (
              <p className="m-0 text-base leading-[1.6] text-muted">
                {t("הדפדפן לא נתן הרשאה למיקום. בטלפון: בהגדרות המכשיר צריך לאפשר שירותי מיקום לדפדפן (Chrome או Safari), ואז לנסות שוב. אם האתר נפתח מתוך וואטסאפ או אינסטגרם, כדאי לפתוח אותו בדפדפן עצמו.")}
              </p>
            )}
            {geo.status === "timeout" && (
              <p className="m-0 text-base leading-[1.6] text-muted">{t("לא הצלחנו לקבל מיקום מהטלפון. כדאי לבדוק ששירותי המיקום פועלים ושאישרת לאתר גישה למיקום, ואז לנסות שוב.")}</p>
            )}
            {geo.status === "error" && <p className="m-0 text-base leading-[1.6] text-muted">{t("לא הצלחנו לאתר סניפים כרגע. נסו שוב בעוד רגע.")}</p>}
          </div>
        )}

        {/* Chains */}
        <div className="mt-[clamp(28px,3vw,44px)] grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-[clamp(14px,1.6vw,24px)]">
          {chains.map((c) => {
            const n = productCount(c);
            return (
              <article key={c.id} className="flex flex-col rounded-[24px] bg-white p-[clamp(20px,2.2vw,32px)] cmp:shadow-[0_24px_50px_-34px_rgba(12,23,51,.35)] max-cmp:bg-paper">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <ChainLogo chain={c} className="mb-4" />
                    <div className="text-[13px] text-muted">{t(c.country)}</div>
                    <h3 className="m-0 mt-1.5 font-display text-[clamp(36px,3vw,48px)] font-normal leading-none text-right" dir="ltr">
                      {t(c.name)}
                    </h3>
                  </div>
                  {c.website && (
                    <a href={c.website} target="_blank" rel="noopener noreferrer" aria-label={tf("האתר של {a}", { a: t(c.name) })} className="grid h-11 w-11 flex-none place-items-center rounded-full bg-paper text-ink hover:bg-ink hover:text-white">
                      <ExternalLink size={18} aria-hidden="true" />
                    </a>
                  )}
                </div>
                <p className="mb-0 mt-4 flex-1 text-base leading-[1.6] text-muted">{t(c.description)}</p>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-5">
                  <button
                    type="button"
                    onClick={() => onShowProducts(c.productKeyword)}
                    disabled={!n}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-2 border-none bg-transparent p-0 text-[15px] text-ink transition-colors hover:text-blue disabled:cursor-default disabled:text-muted [&>span]:transition-transform hover:[&>span]:-translate-x-1 ltr:hover:[&>span]:translate-x-1",
                    )}
                  >
                    {n ? tf("{a} מוצרים מהרשימה מצוינים ברשת", { a: t(n) }) : t("מוצרים מהרשימה")} <span aria-hidden="true">{t("←")}</span>
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/${encodeURIComponent(`${c.name} supermarket ${c.country === "תאילנד" ? "Thailand" : ""}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[15px] text-blue underline underline-offset-4 hover:text-accent"
                  >
                    <MapPin size={16} aria-hidden="true" />
                    {t("כל הסניפים במפה")}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mb-0 mt-8 text-[15px] text-muted">
          {t("מכירים רשת שמוכרת מוצרים מהרשימה?")}{" "}
          <SiteLink to="/suggest?type=supermarket" className="text-blue underline underline-offset-4">{t("ספרו לנו")}</SiteLink>
        </p>
      </div>
    </section>
  );
}
