import { useCallback, useEffect, useMemo, useState } from "react";
import { Lines, PageTitle } from "../PageText";
import { pageText } from "@/data/pages";
import { Loader2, LocateFixed, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { RESTAURANTS, type Authority, type Restaurant } from "@/data/restaurants";
import { TYPE_DOT, type KType } from "../data";
import { SiteLink } from "../SiteLink";
import { RestaurantCard } from "./RestaurantCard";
import { FilterSelect } from "./FilterSelect";
import { fmtKm, km, restaurantPoint } from "./geo";
import { t, tf } from "@/i18n";

const NEAR_KM = 50;
type Geo = { status: "idle" | "locating" | "done" | "denied" | "timeout" | "error"; at?: [number, number] };

const COUNTRY_ORDER = ["קפריסין", "יוון", "תאילנד", "הונגריה"];
const COUNTRIES = [...new Set(RESTAURANTS.map((r) => r.country))].sort((a, b) => COUNTRY_ORDER.indexOf(a) - COUNTRY_ORDER.indexOf(b));
const TYPES: ("הכל" | KType)[] = ["הכל", "בשרי", "חלבי", "פרווה"];
const AUTHS: ("הכל" | Authority)[] = ["הכל", "vaad", "recommended"];
const AUTH_CHIP: Record<"הכל" | Authority, string> = { "הכל": "הכל", vaad: "בפיקוח ועד רבני אירופה", recommended: "בהמלצת ועד רבני אירופה" };
/** Restaurants shown per "load more" step: fewer on phones, where each card fills the screen. */
const pageSize = () => (typeof window !== "undefined" && window.matchMedia("(max-width: 759px)").matches ? 15 : 20);

/**
 * Filters survive a visit to a restaurant's page and back (and "all restaurants in X" links preset the country).
 * Kept in memory only, so a fresh visit starts clean.
 */
type DirState = { country: string; type: "הכל" | KType; auth: "הכל" | Authority; rq: string; limit: number };
let saved: DirState | null = null;
export const presetDirectoryCountry = (country: string) => {
  saved = { country, type: "הכל", auth: "הכל", rq: "", limit: 0 };
};

const norm = (s: string) => s.toLowerCase().replace(/['"׳״`]/g, "");
const haystack = (r: Restaurant) => norm([r.name, r.city, r.country, r.description, r.address].join(" "));

export function Directory() {
  const [country, setCountry] = useState(saved?.country ?? "הכל");
  const [type, setType] = useState<"הכל" | KType>(saved?.type ?? "הכל");
  const [auth, setAuth] = useState<"הכל" | Authority>(saved?.auth ?? "הכל");
  const [rq, setRq] = useState(saved?.rq ?? "");
  const [page] = useState(pageSize);
  const [limit, setLimit] = useState(() => Math.max(saved?.limit ?? 0, page));
  useEffect(() => {
    saved = { country, type, auth, rq, limit };
  }, [country, type, auth, rq, limit]);

  const q = norm(rq.trim());
  const matches = useCallback(
    (r: Restaurant, skipCountry = false, skipAuth = false, skipType = false) =>
      (skipCountry || country === "הכל" || r.country === country) &&
      (skipType || type === "הכל" || r.type === type) &&
      (skipAuth || auth === "הכל" || r.authority === auth) &&
      (!q || haystack(r).includes(q)),
    [country, type, auth, q],
  );
  // "Near me": the visitor's position sorts the list by distance.
  const [geo, setGeo] = useState<Geo>({ status: "idle" });
  const locate = () => {
    if (!navigator.geolocation) return setGeo({ status: "error" });
    setGeo({ status: "locating" });
    // Phones can sit on the permission prompt without ever answering; don't spin forever.
    let settled = false;
    const finish = (g: Geo) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(guard);
      setGeo(g);
    };
    const guard = window.setTimeout(() => finish({ status: "timeout" }), 20000);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        finish({ status: "done", at: [coords.latitude, coords.longitude] });
        setCountry("הכל");
        setLimit(page);
      },
      (err) => finish({ status: err.code === err.PERMISSION_DENIED ? "denied" : err.code === err.TIMEOUT ? "timeout" : "error" }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    );
  };
  const distOf = useMemo(() => {
    const m = new Map<string, number>();
    if (geo.status === "done" && geo.at) for (const r of RESTAURANTS) {
      const p = restaurantPoint(r);
      if (p) m.set(r.id, km(geo.at, [p.lat, p.lon]));
    }
    return m;
  }, [geo]);
  const nearMode = distOf.size > 0;
  const filtered = useMemo(() => {
    const list = RESTAURANTS.filter((r) => matches(r));
    return nearMode ? list.filter((r) => distOf.has(r.id)).sort((a, b) => distOf.get(a.id)! - distOf.get(b.id)!) : list;
  }, [matches, nearMode, distOf]);
  const nearest = nearMode && filtered.length ? distOf.get(filtered[0].id)! : 0;
  const countFor = (c: string) => RESTAURANTS.filter((r) => matches(r, true) && (c === "הכל" || r.country === c)).length;

  const reset = () => {
    setCountry("הכל");
    setType("הכל");
    setAuth("הכל");
    setRq("");
    setLimit(page);
  };
  // Any filter change starts the list from the top again.
  const withReset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setLimit(page);
  };

  return (
    <section id="directory" data-screen-label="Restaurants directory" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] cmp:rounded-[32px] pb-[clamp(48px,7vw,112px)] pt-[clamp(28px,3.6vw,56px)]">
        <nav aria-label={t("פירורי לחם")} data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            {t("דף הבית")}
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            {t("מסעדות כשרות")}
          </span>
        </nav>

        <div className="mt-[clamp(28px,4vw,64px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <h1 className="m-0 font-display text-[clamp(68px,11vw,196px)] font-normal leading-[.86]">
            <span className="block overflow-hidden pb-[.06em]">
              <span data-line className="block">
                <PageTitle page="restaurants" />
              </span>
            </span>
          </h1>
          <div data-hero-in="100" className="w-[min(100%,420px)] dsk:mb-[calc(clamp(68px,11vw,196px)*0.107-11px)]">
            <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">
              <Lines text={pageText("restaurants", "intro")} />
            </p>
          </div>
        </div>

        {/* Filters */}
        <div data-hero-in="200" className="-mx-[calc(20px-2.5vw)] mt-[clamp(40px,4.4vw,72px)] flex cmp:mx-0 flex-wrap items-center gap-3 rounded-[24px] bg-paper p-[clamp(12px,1.4vw,20px)]">
          <div className="relative min-w-[min(100%,220px)] flex-1 dsk:max-w-[240px]">
            <label htmlFor="dir-q" className="sr-only">
              {t("חיפוש מסעדה")}
            </label>
            <Search size={20} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute start-5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="dir-q"
              type="search"
              value={rq}
              onChange={(e) => withReset(setRq)(e.target.value)}
              placeholder={t("חיפוש מסעדה")}
              autoComplete="off"
              className="h-14 w-full rounded-full border-[1.5px] border-transparent bg-white pe-12 ps-[52px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] focus:border-blue [&::-webkit-search-cancel-button]:hidden"
            />
            {rq && (
              <button
                type="button"
                onClick={() => withReset(setRq)("")}
                aria-label={t("ניקוי החיפוש")}
                className="absolute end-3 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-none bg-paper text-ink hover:bg-ink hover:text-white"
              >
                <X size={16} strokeWidth={2} />
              </button>
            )}
          </div>
          {nearMode ? (
            <button
              type="button"
              onClick={() => setGeo({ status: "idle" })}
              className="inline-flex h-14 w-full flex-none cursor-pointer items-center justify-center gap-2 rounded-full border-none bg-blue px-4 cmp:w-auto text-[15px] text-white hover:bg-ink"
            >
              <LocateFixed size={18} aria-hidden="true" /> {t("ממוין לפי מרחק ממך")} <X size={16} aria-label={t("ביטול")} />
            </button>
          ) : (
            <button
              type="button"
              onClick={locate}
              disabled={geo.status === "locating"}
              className="inline-flex h-14 w-full flex-none cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-transparent bg-white px-4 cmp:w-auto text-[15px] text-ink hover:bg-ink hover:text-white disabled:cursor-wait"
            >
              {geo.status === "locating" ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <LocateFixed size={18} aria-hidden="true" />}
              {geo.status === "locating" ? t("מאתרים את המיקום שלך…") : t("מסעדות קרובות אליי")}
            </button>
          )}
          <div role="group" aria-label={t("סינון לפי סוג")} className="hidden gap-1 rounded-full bg-white p-1 cmp:flex">
            {TYPES.map((x) => {
              const on = type === x;
              return (
                <button
                  key={x}
                  type="button"
                  onClick={() => withReset(setType)(x)}
                  aria-pressed={on}
                  className={cn(
                    "flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border-none px-3 text-[15px] font-normal transition-all duration-[250ms] cmp:flex-none cmp:px-[18px]",
                    on ? "bg-ink text-white" : "bg-transparent text-muted hover:text-ink",
                  )}
                >
                  <span className={cn("h-2 w-2 rounded-full", x === "הכל" ? (on ? "bg-white" : "bg-ink") : TYPE_DOT[x])} />
                  {t(x)}
                </button>
              );
            })}
          </div>
          <FilterSelect<"הכל" | KType>
            label={t("סוג:")}
            value={type}
            onChange={withReset(setType)}
            options={TYPES.map((t) => ({
              value: t,
              label: t,
              count: RESTAURANTS.filter((r) => matches(r, false, false, true) && (t === "הכל" || r.type === t)).length,
            }))}
            className="w-full cmp:hidden"
          />
          <FilterSelect
            label={t("מדינה:")}
            value={country}
            onChange={withReset(setCountry)}
            options={["הכל", ...COUNTRIES].map((c) => ({ value: c, label: c === "הכל" ? "כל המדינות" : c, count: countFor(c) }))}
            className="min-w-[200px] flex-1 cmp:flex-none dsk:min-w-[170px]"
          />
          <FilterSelect<"הכל" | Authority>
            label={t("כשרות:")}
            value={auth}
            onChange={withReset(setAuth)}
            options={AUTHS.map((a) => ({
              value: a,
              label: AUTH_CHIP[a],
              count: RESTAURANTS.filter((r) => matches(r, false, true) && (a === "הכל" || r.authority === a)).length,
            }))}
            className="min-w-[200px] flex-1 cmp:flex-none dsk:min-w-[170px]"
          />
        </div>

        {/* Near me: messages */}
        <div className="mt-3 empty:hidden">
          <h2 className="sr-only">{t("רשימת העסקים")}</h2>
          <p aria-live="polite" className="m-0 text-[15px] empty:hidden leading-[1.5] text-muted">
            {geo.status === "denied" && t("לא קיבלנו הרשאה למיקום. אפשר לאשר מיקום בהגדרות הדפדפן, או לבחור מדינה.")}
            {geo.status === "timeout" && t("איתור המיקום לקח יותר מדי זמן. ודאו ששירותי המיקום בטלפון פועלים ונסו שוב. אם פתחתם את האתר מתוך וואטסאפ או פייסבוק, נסו לפתוח אותו בדפדפן.")}
            {geo.status === "error" && t("לא הצלחנו לאתר מיקום כרגע. נסו שוב, או בחרו מדינה.")}
            {nearMode && filtered.length > 0 &&
              (nearest > NEAR_KM
                ? tf("אין מסעדות ברדיוס {a} ק״מ ממך. הקרובה ביותר נמצאת במרחק {b}, והרשימה ממוינת מהקרובה לרחוקה.", { a: t(NEAR_KM), b: t(fmtKm(nearest)) })
                : t("המסעדות ממוינות מהקרובה אליך לרחוקה."))}
          </p>
        </div>

        <p aria-live="polite" className="sr-only">
          {filtered.length} {t("מסעדות נמצאו")}
        </p>

        {filtered.length > 0 ? (
          <div className="-mx-[calc(20px-2.5vw)] mt-[clamp(24px,2.6vw,40px)] grid cmp:mx-0 grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] dsk:grid-cols-4 gap-[clamp(14px,1.6vw,24px)]">
            {filtered.slice(0, limit).map((r) => (
              <RestaurantCard key={r.id} r={r} distance={nearMode ? tf("{a} ממך{b}", { a: t(fmtKm(distOf.get(r.id)!)), b: t(restaurantPoint(r)?.approx ? " (משוער)" : "") }) : undefined} />
            ))}
          </div>
        ) : (
          <div className="py-16 text-center">
            <div className="font-display text-4xl">{t("לא נמצאו מסעדות בסינון הזה")}</div>
            <p className="mx-auto mb-0 mt-3 max-w-[420px] text-base leading-[1.6] text-muted">
              {t("מכירים מסעדה כשרה שחסרה כאן?")}{" "}
              <SiteLink to="/join" className="text-blue underline underline-offset-4">
                {t("ספרו לנו עליה")}
              </SiteLink>
            </p>
            <button type="button" onClick={reset} className="mt-6 h-12 cursor-pointer rounded-full border-[1.5px] border-ink bg-transparent px-[22px] font-bold hover:bg-ink hover:text-white">
              {t("ניקוי הסינון")}
            </button>
          </div>
        )}

        {filtered.length > limit && (
          <div className="mt-[clamp(32px,3.6vw,56px)] flex justify-center">
            <button
              type="button"
              onClick={() => setLimit((l) => l + page)}
              className="inline-flex h-[52px] cursor-pointer items-center gap-2.5 rounded-full border-none bg-ink px-[26px] text-base font-normal text-white hover:bg-blue"
            >
              {t("הצגת עוד מסעדות")}
              <span className="font-mono text-[13px] text-white/60">{filtered.length - limit}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
