import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ScanBarcode, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { GENERAL_NOTE, PRODUCTS, PRODUCT_CATEGORIES, type KosherType, type Product } from "@/data/products";
import { SiteLink } from "../SiteLink";
import { TYPE_DOT } from "../data";
import { FilterSelect } from "../restaurants/FilterSelect";
import { ProductCard } from "./ProductCard";
import { Pagination } from "./Pagination";
import { SubmitProductForm } from "./SubmitProductForm";

const BarcodeScanner = lazy(() => import("./BarcodeScanner").then((m) => ({ default: m.BarcodeScanner })));

const ALL = "הכל";
const CATEGORIES = PRODUCT_CATEGORIES.filter((c) => PRODUCTS.some((p) => p.category === c));
const COUNTRIES = [...new Set(PRODUCTS.map((p) => p.country))];
const KTYPES: (typeof ALL | KosherType)[] = [ALL, "בשרי", "חלבי", "פרווה"];
const pageSize = () => (typeof window !== "undefined" && window.matchMedia("(max-width: 759px)").matches ? 16 : 20);

/** Lower-case, drop geresh/quotes and niqqud so "צ'יפס", "צ׳יפס" and "ציפס" all match. */
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[֑-ׇ]/g, "")
    .replace(/['"׳״`’&.\-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const index = new Map<string, string>(PRODUCTS.map((p) => [p.id, norm([p.name, p.brand, p.category, p.certification, ...p.notes].join(" "))]));

/** Digits-only queries are barcodes (prefix match, spaces ignored); anything else must match every word. */
function matchesQuery(p: Product, raw: string) {
  const digits = raw.replace(/[\s-]/g, "");
  if (/^\d{3,}$/.test(digits)) return p.barcodes.some((b) => b.includes(digits));
  const words = norm(raw).split(" ").filter(Boolean);
  const hay = index.get(p.id)!;
  return words.every((w) => hay.includes(w));
}

const SEARCH_EVENT = "kk:product-search";
/** Lets other sections on the page (e.g. the supermarkets list) run a search in the directory. */
export const requestProductSearch = (q: string) => window.dispatchEvent(new CustomEvent<string>(SEARCH_EVENT, { detail: q }));

export function ProductsDirectory() {
  // ?q= lets other pages (e.g. the home barcode box) deep-link into a search.
  const [rq, setRq] = useState(() => (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("q") ?? "" : ""));
  const [cat, setCat] = useState<string>(ALL);
  const [country, setCountry] = useState<string>(ALL);
  const [ktype, setKtype] = useState<(typeof KTYPES)[number]>(ALL);
  const [scanning, setScanning] = useState(false);
  const [per] = useState(pageSize);
  const [page, setPage] = useState(1);

  const q = rq.trim();
  const match = (p: Product, skip?: "cat" | "country" | "ktype") =>
    (skip === "cat" || cat === ALL || p.category === cat) &&
    (skip === "country" || country === ALL || p.country === country) &&
    (skip === "ktype" || ktype === ALL || p.kosherType === ktype) &&
    (!q || matchesQuery(p, q));
  const filtered = useMemo(() => PRODUCTS.filter((p) => match(p)), [q, cat, country, ktype]); // eslint-disable-line react-hooks/exhaustive-deps
  const totalPages = Math.max(1, Math.ceil(filtered.length / per));
  const cur = Math.min(page, totalPages);
  const countBy = (skip: "cat" | "country" | "ktype", ok: (p: Product) => boolean) => PRODUCTS.filter((p) => match(p, skip) && ok(p)).length;

  const withReset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };
  const onScan = useCallback((code: string) => {
    setScanning(false);
    setRq(code);
    setCat(ALL);
    setCountry(ALL);
    setKtype(ALL);
    setPage(1);
    requestAnimationFrame(() => document.getElementById("prod-results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);
  useEffect(() => {
    const on = (e: Event) => onScan((e as CustomEvent<string>).detail);
    window.addEventListener(SEARCH_EVENT, on);
    return () => window.removeEventListener(SEARCH_EVENT, on);
  }, [onScan]);
  const reset = () => {
    setRq("");
    setCat(ALL);
    setCountry(ALL);
    setKtype(ALL);
    setPage(1);
  };
  const filtersOn = !!q || cat !== ALL || country !== ALL || ktype !== ALL;
  const note = GENERAL_NOTE[country] ?? (COUNTRIES.length === 1 ? GENERAL_NOTE[COUNTRIES[0]] : undefined);

  return (
    <section id="products" data-screen-label="Products directory" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,7vw,112px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
        <nav aria-label="פירורי לחם" data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            דף הבית
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            מוצרים כשרים
          </span>
        </nav>

        <div className="mt-[clamp(28px,4vw,64px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <h1 className="m-0 font-display text-[clamp(68px,11vw,196px)] font-normal leading-[.86]">
            <span className="block overflow-hidden pb-[.06em]">
              <span data-line className="block">
                מוצרים <span className="text-blue">כשרים</span>
              </span>
            </span>
          </h1>
          <div data-hero-in="100" className="w-[min(100%,420px)] dsk:mb-[calc(clamp(68px,11vw,196px)*0.107-11px)]">
            <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">
              מאגר מוצרים מהסופרמרקט שנבדקו ואושרו ע״י הרבנים.
              <br />
              חפשו לפי שם או ברקוד, וסננו לפי סוג מוצר ומדינה.
            </p>
          </div>
        </div>

        {/* Search + filters: one row on desktop, same order and look as the restaurants directory. */}
        <div data-hero-in="200" className="-mx-[calc(20px-2.5vw)] mt-[clamp(40px,4.4vw,72px)] flex flex-wrap items-center gap-3 rounded-[24px] bg-paper p-[clamp(12px,1.4vw,20px)] cmp:mx-0">
          <div className="relative min-w-[min(100%,240px)] flex-1">
            <label htmlFor="prod-q" className="sr-only">
              חיפוש מוצר לפי שם או ברקוד
            </label>
            <Search size={20} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="prod-q"
              type="search"
              value={rq}
              onChange={(e) => withReset(setRq)(e.target.value)}
              placeholder="שם מוצר, מותג או ברקוד"
              autoComplete="off"
              enterKeyHint="search"
              className="h-14 w-full rounded-full border-[1.5px] border-transparent bg-white pe-[130px] ps-[52px] cmp:pe-[172px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] focus:border-blue [&::-webkit-search-cancel-button]:hidden"
            />
            <div className="absolute left-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
              {rq && (
                <button
                  type="button"
                  onClick={() => withReset(setRq)("")}
                  aria-label="ניקוי החיפוש"
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border-none bg-paper text-ink hover:bg-ink hover:text-white"
                >
                  <X size={16} strokeWidth={2} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setScanning(true)}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-none bg-accent px-4 text-[15px] font-bold text-white transition-colors duration-[250ms] hover:bg-accent-hover"
              >
                <ScanBarcode size={20} strokeWidth={2} aria-hidden="true" />
                <span className="cmp:hidden">סריקה</span>
                <span className="hidden cmp:inline">סריקת ברקוד</span>
              </button>
            </div>
          </div>
          <div role="group" aria-label="סינון לפי סוג כשרות" className="hidden gap-1 rounded-full bg-white p-1 cmp:flex">
            {KTYPES.map((t) => {
              const on = ktype === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => withReset(setKtype)(t)}
                  aria-pressed={on}
                  className={cn(
                    "flex h-12 flex-none cursor-pointer items-center justify-center gap-2 rounded-full border-none px-[18px] text-[15px] font-normal transition-all duration-[250ms]",
                    on ? "bg-ink text-white" : "bg-transparent text-muted hover:text-ink",
                  )}
                >
                  <span className={cn("h-2 w-2 rounded-full", t === ALL ? (on ? "bg-white" : "bg-ink") : TYPE_DOT[t])} />
                  {t}
                </button>
              );
            })}
          </div>
          <FilterSelect<(typeof KTYPES)[number]>
            label="סוג:"
            value={ktype}
            onChange={withReset(setKtype)}
            options={KTYPES.map((t) => ({ value: t, label: t, count: countBy("ktype", (p) => t === ALL || p.kosherType === t) }))}
            className="w-full cmp:hidden"
          />
          <FilterSelect
            label="מדינה:"
            value={country}
            onChange={withReset(setCountry)}
            options={[ALL, ...COUNTRIES].map((c) => ({ value: c, label: c === ALL ? "כל המדינות" : c, count: countBy("country", (p) => c === ALL || p.country === c) }))}
            className="min-w-[190px] flex-1 cmp:flex-none"
          />
          <FilterSelect
            label="מוצר:"
            value={cat}
            onChange={withReset(setCat)}
            options={[ALL, ...CATEGORIES].map((c) => ({ value: c, label: c === ALL ? "כל המוצרים" : c, count: countBy("cat", (p) => c === ALL || p.category === c) }))}
            className="min-w-[190px] flex-1 cmp:flex-none"
          />
        </div>

        {note && (
          <p className="mb-0 mt-5 flex items-start gap-2.5 text-[15px] leading-[1.5] text-muted">
            <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-accent" />
            {note}
          </p>
        )}

        <div id="prod-results" className="mt-6 flex scroll-mt-28 items-center justify-between gap-4">
          <p aria-live="polite" className="m-0 text-[15px] text-muted">
            <span className="font-mono text-ink">{filtered.length}</span> מוצרים {filtersOn ? "נמצאו" : "במאגר"}
          </p>
          {filtersOn && filtered.length > 0 && (
            <button type="button" onClick={reset} className="cursor-pointer border-none bg-transparent p-0 text-[15px] text-blue underline underline-offset-4 hover:text-accent">
              ניקוי הסינון
            </button>
          )}
        </div>

        {filtered.length > 0 ? (
          <div className="-mx-[calc(20px-2.5vw)] mt-4 grid grid-cols-2 gap-[clamp(10px,1.6vw,24px)] cmp:mx-0 cmp:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] dsk:grid-cols-5">
            {filtered.slice((cur - 1) * per, cur * per).map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <div className="-mx-[calc(20px-2.5vw)] mt-4 grid items-start gap-[clamp(24px,4vw,64px)] rounded-[28px] bg-paper p-[clamp(20px,3vw,44px)] cmp:mx-0 dsk:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
            <div>
              <div className="font-display text-[clamp(36px,3.6vw,56px)] leading-[.95]">
                {q ? (
                  <>
                    לא מצאנו את <span className="text-blue">״{q}״</span> במאגר
                  </>
                ) : (
                  "אין מוצרים בסינון הזה"
                )}
              </div>
              <p className="mb-0 mt-4 max-w-[420px] text-[17px] leading-[1.6] text-muted">
                המוצר עדיין לא נבדק. שלחו אותו לבדיקה והרבנים יחזרו אליכם עם תשובה.
              </p>
              <button type="button" onClick={reset} className="mt-6 h-12 cursor-pointer rounded-full border-[1.5px] border-ink bg-transparent px-[22px] font-bold hover:bg-ink hover:text-white">
                ניקוי הסינון
              </button>
            </div>
            <div className="rounded-[24px] bg-white p-[clamp(18px,2.4vw,32px)]">
              <SubmitProductForm compact initialQuery={q} initialCountry={country === ALL ? "" : country} />
            </div>
          </div>
        )}

        <Pagination
          page={cur}
          total={totalPages}
          onChange={(n) => {
            setPage(n);
            document.getElementById("prod-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      </div>

      {scanning && (
        <Suspense fallback={null}>
          <BarcodeScanner onResult={onScan} onClose={() => setScanning(false)} />
        </Suspense>
      )}
    </section>
  );
}
