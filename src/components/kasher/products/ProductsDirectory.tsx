import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { ScanBarcode, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { GENERAL_NOTE, PRODUCTS, PRODUCT_CATEGORIES, type KosherType, type Product } from "@/data/products";
import { SiteLink } from "../SiteLink";
import { FilterSelect } from "../restaurants/FilterSelect";
import { ProductCard } from "./ProductCard";
import { SubmitProductForm } from "./SubmitProductForm";

const BarcodeScanner = lazy(() => import("./BarcodeScanner").then((m) => ({ default: m.BarcodeScanner })));

const ALL = "הכל";
const CATEGORIES = PRODUCT_CATEGORIES.filter((c) => PRODUCTS.some((p) => p.category === c));
const COUNTRIES = [...new Set(PRODUCTS.map((p) => p.country))];
const KTYPES: (typeof ALL | KosherType)[] = [ALL, ...(["פרווה", "חלבי", "בשרי"] as KosherType[]).filter((t) => PRODUCTS.some((p) => p.kosherType === t))];
const pageSize = () => (typeof window !== "undefined" && window.matchMedia("(max-width: 759px)").matches ? 16 : 24);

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

export function ProductsDirectory() {
  // ?q= lets other pages (e.g. the home barcode box) deep-link into a search.
  const [rq, setRq] = useState(() => (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("q") ?? "" : ""));
  const [cat, setCat] = useState<string>(ALL);
  const [country, setCountry] = useState<string>(ALL);
  const [ktype, setKtype] = useState<(typeof KTYPES)[number]>(ALL);
  const [scanning, setScanning] = useState(false);
  const [page] = useState(pageSize);
  const [limit, setLimit] = useState(page);

  const q = rq.trim();
  const match = (p: Product, skip?: "cat" | "country" | "ktype") =>
    (skip === "cat" || cat === ALL || p.category === cat) &&
    (skip === "country" || country === ALL || p.country === country) &&
    (skip === "ktype" || ktype === ALL || p.kosherType === ktype) &&
    (!q || matchesQuery(p, q));
  const filtered = useMemo(() => PRODUCTS.filter((p) => match(p)), [q, cat, country, ktype]); // eslint-disable-line react-hooks/exhaustive-deps
  const countBy = (skip: "cat" | "country" | "ktype", ok: (p: Product) => boolean) => PRODUCTS.filter((p) => match(p, skip) && ok(p)).length;

  const withReset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setLimit(page);
    };
  const onScan = useCallback((code: string) => {
    setScanning(false);
    setRq(code);
    setCat(ALL);
    setCountry(ALL);
    setKtype(ALL);
    setLimit(pageSize());
    requestAnimationFrame(() => document.getElementById("prod-results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);
  const reset = () => {
    setRq("");
    setCat(ALL);
    setCountry(ALL);
    setKtype(ALL);
    setLimit(page);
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

        {/* Search + filters */}
        <div data-hero-in="200" className="-mx-[calc(20px-2.5vw)] mt-[clamp(40px,4.4vw,72px)] flex flex-col gap-3 rounded-[24px] bg-paper p-[clamp(12px,1.4vw,20px)] cmp:mx-0">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[min(100%,260px)] flex-1">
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
                className="h-14 w-full rounded-full border-[1.5px] border-transparent bg-white pe-12 ps-[52px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] focus:border-blue [&::-webkit-search-cancel-button]:hidden"
              />
              {rq && (
                <button
                  type="button"
                  onClick={() => withReset(setRq)("")}
                  aria-label="ניקוי החיפוש"
                  className="absolute left-3 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-none bg-paper text-ink hover:bg-ink hover:text-white"
                >
                  <X size={16} strokeWidth={2} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setScanning(true)}
              className="inline-flex h-14 flex-none cursor-pointer items-center gap-2.5 rounded-full border-none bg-accent px-6 text-base font-bold text-white shadow-[0_14px_30px_-14px_rgba(208,65,40,.9)] transition-colors duration-[250ms] hover:bg-accent-hover max-cmp:w-full max-cmp:justify-center"
            >
              <ScanBarcode size={22} strokeWidth={2} aria-hidden="true" />
              סריקת ברקוד
            </button>
            <FilterSelect
              label="מדינה:"
              value={country}
              onChange={withReset(setCountry)}
              options={[ALL, ...COUNTRIES].map((c) => ({ value: c, label: c === ALL ? "כל המדינות" : c, count: countBy("country", (p) => c === ALL || p.country === c) }))}
              className="min-w-[200px] flex-1 cmp:flex-none"
            />
            <FilterSelect<(typeof KTYPES)[number]>
              label="כשרות:"
              value={ktype}
              onChange={withReset(setKtype)}
              options={KTYPES.map((t) => ({ value: t, label: t === ALL ? "חלבי ופרווה" : t, count: countBy("ktype", (p) => t === ALL || p.kosherType === t) }))}
              className="min-w-[200px] flex-1 cmp:flex-none"
            />
          </div>

          {/* Product type: one tap, with live counts. Scrolls sideways on phones. */}
          <div role="group" aria-label="סינון לפי סוג מוצר" data-lenis-prevent className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] dsk:flex-wrap dsk:overflow-visible [&::-webkit-scrollbar]:hidden">
            {[ALL, ...CATEGORIES].map((c) => {
              const on = cat === c;
              const n = countBy("cat", (p) => c === ALL || p.category === c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => withReset(setCat)(on && c !== ALL ? ALL : c)}
                  aria-pressed={on}
                  disabled={!on && n === 0}
                  className={cn(
                    "flex h-11 flex-none cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border-none px-4 text-[15px] font-normal transition-all duration-[250ms] disabled:cursor-default disabled:opacity-40",
                    on ? "bg-ink text-white" : "bg-white text-ink hover:bg-tint",
                  )}
                >
                  {c === ALL ? "כל המוצרים" : c}
                  <span className={cn("font-mono text-xs", on ? "text-white/60" : "text-muted")}>{n}</span>
                </button>
              );
            })}
          </div>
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
            {filtered.slice(0, limit).map((p) => (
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

        {filtered.length > limit && (
          <div className="mt-[clamp(32px,3.6vw,56px)] flex justify-center">
            <button
              type="button"
              onClick={() => setLimit((l) => l + page)}
              className="inline-flex h-[52px] cursor-pointer items-center gap-2.5 rounded-full border-none bg-ink px-[26px] text-base font-normal text-white hover:bg-blue"
            >
              הצגת עוד מוצרים
              <span className="font-mono text-[13px] text-white/60">{filtered.length - limit}</span>
            </button>
          </div>
        )}
      </div>

      {scanning && (
        <Suspense fallback={null}>
          <BarcodeScanner onResult={onScan} onClose={() => setScanning(false)} />
        </Suspense>
      )}
    </section>
  );
}
