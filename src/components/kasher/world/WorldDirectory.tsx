import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { MapPin, Search, Utensils, X, Globe2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DESTINATIONS, REGIONS, type Region } from "@/data/destinations";
import { RESTAURANTS } from "@/data/restaurants";
import { PRODUCTS } from "@/data/products";
import { SiteLink } from "../SiteLink";
import { RestaurantCard } from "../restaurants/RestaurantCard";
import { presetDirectoryCountry } from "../restaurants/Directory";
import { restaurantPath } from "../restaurants/paths";
import { Highlight } from "../qa/Highlight";
import { DestinationCard } from "./DestinationCard";
import { countryPath } from "./paths";
import { norm, searchWorld } from "./search";

const POPULAR = ["קוסמוי", "אתונה", "פאפוס", "בודפשט", "בשרי בתאילנד", "חלבי ביוון"];
/** Destinations with restaurants first (most first), then the ones still being prepared. */
const ORDERED = [...DESTINATIONS].sort((a, b) => RESTAURANTS.filter((r) => r.country === b.name).length - RESTAURANTS.filter((r) => r.country === a.name).length);
const REST_LIMIT = 8;
const PLURAL = { "בשרי": "בשריות", "חלבי": "חלביות", "פרווה": "פרווה" } as const;

type Option = { key: string; label: string; sub: string; kind: "place" | "restaurant"; go: () => void };

export function WorldDirectory() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [rq, setRq] = useState(params.get("q") ?? "");
  const [region, setRegion] = useState<"הכל" | Region>("הכל");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  // Keep the search in the address, so it can be shared or survive a Back. Written straight to history:
  // a router navigation would make the page scroll back to the top on every keystroke.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const url = new URL(window.location.href);
      if (rq.trim()) url.searchParams.set("q", rq.trim());
      else url.searchParams.delete("q");
      if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
    }, 350);
    return () => window.clearTimeout(t);
  }, [rq]);

  useEffect(() => {
    const close = (e: PointerEvent) => !boxRef.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const query = rq.trim();
  const res = useMemo(() => (query ? searchWorld(query) : null), [query]);
  const effRegion = res?.region ?? (region === "הכל" ? undefined : region);

  const shown = ORDERED.filter((d) => (!res || res.codes.has(d.code)) && (!effRegion || d.region === effRegion));
  const liveShown = shown.filter((d) => RESTAURANTS.some((r) => r.country === d.name));
  const soonShown = shown.filter((d) => !liveShown.includes(d));
  const hl = (code: string, name: string) => (query && res?.places[0]?.dest.code === code ? topCity ?? name : undefined);
  const topCity = res?.places.find((p) => p.city && (!p.fuzzy || res.corrected))?.city?.name;
  const restaurants = res?.restaurants ?? [];
  const terms = query ? norm(query).split(" ").filter((w) => w.length > 1) : [];

  const options: Option[] = res
    ? [
        ...res.places.slice(0, 5).map((p) => ({
          key: `p-${p.dest.code}-${p.city?.name ?? ""}`,
          label: p.city ? p.city.name : p.dest.name,
          sub: `${p.city ? `${p.dest.name} · ` : ""}${p.count ? `${p.count} מסעדות${res.type ? ` ${PLURAL[res.type]}` : ""}` : "המדריך בהכנה"}`,
          kind: "place" as const,
          go: () => navigate(countryPath(p.dest, p.city?.name)),
        })),
        ...restaurants.slice(0, 4).map((r) => ({
          key: `r-${r.id}`,
          label: r.name,
          sub: `${r.city} · ${r.country}`,
          kind: "restaurant" as const,
          go: () => navigate(restaurantPath(r)),
        })),
      ]
    : [];

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && options[active]) options[active].go();
      else {
        setOpen(false);
        document.getElementById("world-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else if (e.key === "Escape") {
      if (open) setOpen(false);
      else setRq("");
    }
  };

  const clear = () => {
    setRq("");
    setActive(-1);
    inputRef.current?.focus();
  };
  const toAllRestaurants = (country?: string) => {
    if (country) presetDirectoryCountry(country);
    navigate("/restaurants");
  };
  const oneCountry = restaurants.length && new Set(restaurants.map((r) => r.country)).size === 1 ? restaurants[0].country : undefined;
  const fuzzyNames = res?.onlyFuzzy ? [...new Set(res.places.map((p) => (p.city ? p.city.name : p.dest.name)))].slice(0, 3) : [];

  return (
    <section id="world-directory" data-screen-label="World directory" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,7vw,112px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
        <nav aria-label="פירורי לחם" data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            דף הבית
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            כשרות בעולם
          </span>
        </nav>

        <div className="mt-[clamp(28px,4vw,64px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <h1 className="m-0 font-display text-[clamp(68px,11vw,196px)] font-normal leading-[.86]">
            <span className="block overflow-hidden pb-[.06em]">
              <span data-line className="block">
                כשרות <span className="text-blue">בעולם</span>
              </span>
            </span>
          </h1>
          <div data-hero-in="100" className="w-[min(100%,440px)] dsk:mb-[calc(clamp(68px,11vw,196px)*0.107-11px)]">
            <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">
              לאן נוסעים? חפשו מדינה, עיר או מסעדה,
              <br className="hidden cmp:block" /> ותראו מה כשר שם לפני שאורזים.
            </p>
            <dl className="m-0 mt-5 flex gap-6 text-ink">
              {[
                [DESTINATIONS.length, "יעדים"],
                [RESTAURANTS.length, "מסעדות"],
                [PRODUCTS.length, "מוצרים מאושרים"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dd className="m-0 font-display text-[34px] leading-none">{n}</dd>
                  <dt className="mt-1 text-[13px] text-muted">{l}</dt>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Smart search */}
        <div data-hero-in="200" className="-mx-[calc(20px-2.5vw)] mt-[clamp(40px,4.4vw,72px)] rounded-[24px] bg-paper p-[clamp(12px,1.4vw,20px)] cmp:mx-0">
          <div className="flex flex-wrap items-center gap-3">
            <div ref={boxRef} className="relative min-w-[min(100%,260px)] flex-1">
              <label htmlFor="world-q" className="sr-only">
                חיפוש יעד, עיר או מסעדה
              </label>
              <Search size={20} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                id="world-q"
                type="search"
                role="combobox"
                aria-expanded={open && options.length > 0}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
                value={rq}
                onChange={(e) => {
                  setRq(e.target.value);
                  setOpen(true);
                  setActive(-1);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKey}
                placeholder="מדינה, עיר או מסעדה (גם באנגלית)"
                autoComplete="off"
                enterKeyHint="search"
                className="h-[60px] w-full rounded-full border-[1.5px] border-transparent bg-white pe-12 ps-[52px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] focus:border-blue [&::-webkit-search-cancel-button]:hidden"
              />
              {rq && (
                <button
                  type="button"
                  onClick={clear}
                  aria-label="ניקוי החיפוש"
                  className="absolute left-3 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-none bg-paper text-ink hover:bg-ink hover:text-white"
                >
                  <X size={16} strokeWidth={2} />
                </button>
              )}

              {open && options.length > 0 && (
                <ul
                  id={listId}
                  role="listbox"
                  aria-label="הצעות"
                  className="absolute inset-x-0 top-[calc(100%+8px)] z-30 m-0 max-h-[min(420px,60vh)] list-none overflow-auto rounded-[22px] bg-white p-2 shadow-[0_30px_60px_-20px_rgba(12,23,51,.35)] ring-1 ring-ink/5"
                >
                  {options.map((o, i) => {
                    const first = i === 0 || options[i - 1].kind !== o.kind;
                    return (
                      <li key={o.key} role="presentation">
                        {first && (
                          <div className="px-3 pb-1 pt-2 text-xs text-muted">{o.kind === "place" ? (res?.onlyFuzzy || res?.corrected ? "אולי התכוונתם ל:" : "יעדים") : "מסעדות"}</div>
                        )}
                        <div
                          id={`${listId}-${i}`}
                          role="option"
                          aria-selected={i === active}
                          onPointerDown={(e) => e.preventDefault()}
                          onClick={o.go}
                          onPointerMove={() => setActive(i)}
                          className={cn("flex cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2.5", i === active ? "bg-paper" : "bg-transparent")}
                        >
                          <span className={cn("grid h-9 w-9 flex-none place-items-center rounded-full", o.kind === "place" ? "bg-tint text-blue" : "bg-meat-bg text-meat")}>
                            {o.kind === "place" ? <MapPin size={17} strokeWidth={2} /> : <Utensils size={16} strokeWidth={2} />}
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate text-[16px] text-ink">
                              <Highlight text={o.label} terms={terms} />
                            </span>
                            <span className="truncate text-[13px] text-muted">{o.sub}</span>
                          </span>
                          <span aria-hidden="true" className="ms-auto text-muted">
                            ←
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div role="group" aria-label="סינון לפי אזור" className="flex w-full gap-1 overflow-x-auto rounded-full bg-white p-1 cmp:w-auto">
              {(["הכל", ...REGIONS] as const).map((r) => {
                const on = (res?.region ?? region) === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRegion(r)}
                    aria-pressed={on}
                    className={cn(
                      "flex h-[52px] flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border-none px-2.5 text-[14px] cmp:text-[15px] font-normal transition-all duration-[250ms] cmp:flex-none cmp:px-[18px]",
                      on ? "bg-ink text-white" : "bg-transparent text-muted hover:text-ink",
                    )}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          {!query && (
            <div className="mt-3 flex flex-wrap items-center gap-2 px-1">
              <span className="text-[13px] text-muted">חיפושים נפוצים:</span>
              {POPULAR.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setRq(p);
                    setOpen(false);
                  }}
                  className="h-8 cursor-pointer rounded-full border-none bg-white px-3.5 text-[14px] text-ink transition-colors hover:bg-ink hover:text-white"
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        <p aria-live="polite" className="sr-only">
          {query ? `${shown.length} יעדים ו־${restaurants.length} מסעדות נמצאו` : ""}
        </p>

        <div id="world-results" className="scroll-mt-[110px]">
          {res?.corrected && (
            <p className="mb-0 mt-6 text-[16px] text-muted">
              מציגים תוצאות עבור <strong className="font-bold text-ink">{res.corrected}</strong>. חיפשתם &quot;{query}&quot;.
            </p>
          )}
          {fuzzyNames.length > 0 && (
            <p className="mb-0 mt-6 text-[16px] text-muted">
              לא מצאנו בדיוק את &quot;{query}&quot;. אולי התכוונתם ל
              {fuzzyNames.map((n, i) => (
                <span key={n}>
                  {i > 0 && " או "}
                  <button type="button" onClick={() => setRq(n)} className="cursor-pointer border-none bg-transparent p-0 text-[16px] text-blue underline underline-offset-4">
                    {n}
                  </button>
                </span>
              ))}
              ?
            </p>
          )}

          {/* Restaurants the search found come first: that's what the traveller is after. */}
          {restaurants.length > 0 && (
            <div className="mt-[clamp(28px,3vw,48px)]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 className="m-0 font-display text-[clamp(36px,3.6vw,56px)] font-normal leading-none">
                  {restaurants.length} מסעדות{res?.type ? ` ${PLURAL[res.type]}` : ""}
                  {topCity ? ` ב${topCity}` : oneCountry ? ` ב${oneCountry}` : ""}
                </h2>
                {restaurants.length > REST_LIMIT && (
                  <button
                    type="button"
                    onClick={() => toAllRestaurants(oneCountry)}
                    className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-ink bg-transparent px-5 text-[15px] hover:bg-ink hover:text-white"
                  >
                    לכל המסעדות <span aria-hidden="true">←</span>
                  </button>
                )}
              </div>
              <div className="-mx-[calc(20px-2.5vw)] mt-5 grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-[clamp(14px,1.6vw,24px)] cmp:mx-0 dsk:grid-cols-4">
                {restaurants.slice(0, REST_LIMIT).map((r) => (
                  <RestaurantCard key={r.id} r={r} />
                ))}
              </div>
            </div>
          )}

          {shown.length > 0 ? (
            <div className="mt-[clamp(32px,3.6vw,56px)]">
              {(query || restaurants.length > 0) && (
                <h2 className="m-0 mb-5 font-display text-[clamp(36px,3.6vw,56px)] font-normal leading-none">{shown.length === 1 ? "היעד" : "יעדים"}</h2>
              )}
              {liveShown.length > 0 && (
                <div className="-mx-[calc(20px-2.5vw)] grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-[clamp(14px,1.6vw,24px)] cmp:mx-0 dsk:grid-cols-4">
                  {liveShown.map((d) => (
                    <DestinationCard key={d.code} d={d} highlight={hl(d.code, d.name)} />
                  ))}
                </div>
              )}
              {soonShown.length > 0 && (
                <div className={cn(liveShown.length > 0 && "mt-[clamp(32px,3.6vw,56px)]")}>
                  {liveShown.length > 0 && (
                    <h3 className="m-0 mb-4 text-[15px] font-normal text-muted">
                      יעדים נוספים <span className="text-ink">· המדריך בהכנה</span>
                    </h3>
                  )}
                  <div className="-mx-[calc(20px-2.5vw)] grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-[clamp(12px,1.4vw,20px)] cmp:mx-0">
                    {soonShown.map((d) => (
                      <DestinationCard key={d.code} d={d} highlight={hl(d.code, d.name)} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            !restaurants.length && (
              <div className="py-16 text-center">
                <Globe2 size={40} strokeWidth={1.5} className="mx-auto text-blue" aria-hidden="true" />
                <div className="mt-4 font-display text-4xl">עוד אין לנו מדריך ל&quot;{query}&quot;</div>
                <p className="mx-auto mb-0 mt-3 max-w-[460px] text-base leading-[1.6] text-muted [text-wrap:pretty]">
                  נוסעים לשם? שלחו שאלה לרב ונבדוק עבורכם אילו מקומות ומוצרים כשרים יש ביעד.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <SiteLink to="/qa" className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-[22px] font-bold text-white hover:bg-accent-hover hover:text-white">
                    שאלה לרב <span aria-hidden="true">←</span>
                  </SiteLink>
                  <button type="button" onClick={clear} className="h-12 cursor-pointer rounded-full border-[1.5px] border-ink bg-transparent px-[22px] font-bold hover:bg-ink hover:text-white">
                    לכל היעדים
                  </button>
                </div>
              </div>
            )
          )}
        </div>

        {/* For business owners abroad */}
        <div
          data-reveal="0"
          className="relative -mx-[calc(20px-2.5vw)] mt-[clamp(48px,6vw,96px)] grid items-center gap-6 overflow-hidden rounded-[28px] bg-ink px-[clamp(22px,4vw,64px)] py-[clamp(32px,4vw,64px)] text-paper cmp:mx-0 cmp:grid-cols-[1fr_auto]"
        >
          <div aria-hidden="true" className="pointer-events-none absolute -left-[10%] -top-[60%] aspect-square w-[min(60vw,560px)] rounded-full border border-dashed border-sky/25" />
          <div className="relative">
            <h2 className="m-0 font-display text-[clamp(38px,4.4vw,72px)] font-normal leading-[.95] [text-wrap:balance]">
              יש לכם עסק <span className="text-sky">בחו״ל?</span>
            </h2>
            <p className="mb-0 mt-4 max-w-[560px] text-[17px] leading-[1.6] text-mist [text-wrap:pretty]">
              מסעדה, מלון, מפעל או קייטרינג: ועד רבני אירופה מעניק פיקוח, ליווי ותעודת כשרות מוכרת בכל יעד, ופותח את העסק לאלפי מטיילים וקהילות.
            </p>
          </div>
          <SiteLink
            to="#contact"
            className="relative inline-flex h-[52px] w-fit items-center gap-2.5 whitespace-nowrap rounded-full bg-accent px-[26px] font-bold text-white hover:bg-accent-hover hover:text-white"
          >
            <span className="font-normal">בקשת כשרות לעסק</span> <span aria-hidden="true">←</span>
          </SiteLink>
        </div>
      </div>
    </section>
  );
}
