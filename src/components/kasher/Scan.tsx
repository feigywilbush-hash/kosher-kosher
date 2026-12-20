import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Accent, Lines } from "./PageText";
import { pageText } from "@/data/pages";
import { useNavigate } from "react-router-dom";
import { t } from "@/i18n";

const BarcodeScanner = lazy(() => import("./products/BarcodeScanner").then((m) => ({ default: m.BarcodeScanner })));

const CORNERS = [
  "start-0 top-0 border-s-4 border-t-4 rounded-ss-[14px]",
  "end-0 top-0 border-e-4 border-t-4 rounded-se-[14px]",
  "bottom-0 start-0 border-b-4 border-s-4 rounded-es-[14px]",
  "bottom-0 end-0 border-b-4 border-e-4 rounded-ee-[14px]",
];

/** Deterministic pseudo-barcode bars seeded from the code. */
function makeBars(code: string) {
  let seed = 7;
  for (const ch of code) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: 46 }, (_, i) => {
    const guard = i < 3 || i > 42 || (i > 21 && i < 25);
    return { f: guard ? 1 : 1 + Math.floor(rnd() * 3.4), dark: i % 2 === 0 };
  });
}

export function Scan() {
  const [barcode, setBarcode] = useState("");
  const [camera, setCamera] = useState(false);
  const navigate = useNavigate();
  const laserRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const anim = laserRef.current?.animate(
      [
        { top: "0%", transform: "scaleY(1)" },
        { top: "100%", transform: "scaleY(1)", offset: 0.5 },
        { top: "100%", transform: "scaleY(-1)", offset: 0.5001 },
        { top: "0%", transform: "scaleY(-1)" },
      ],
      { duration: 2600, iterations: Infinity, easing: "linear" },
    );
    return () => anim?.cancel();
  }, []);

  /** Runs the search on the products page and lands on its results. */
  const search = (q: string) => {
    const v = q.trim();
    navigate(v ? `/products?q=${encodeURIComponent(v)}#prod-results` : "/products#prod-results");
  };
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcode.trim()) return;
    search(barcode);
  };

  const digits = barcode.replace(/\D/g, "");
  const bars = useMemo(() => makeBars(digits || "7290000123456"), [digits]);
  const bc = digits || "7290000123456";
  const shown = bc.length === 13 ? `${bc[0]} ${bc.slice(1, 7)} ${bc.slice(7)}` : bc;

  return (
    <section id="scan" data-screen-label="Barcode" className="mx-auto max-w-[1480px] scroll-mt-[90px] px-[clamp(20px,4.6vw,80px)] pb-[clamp(80px,10vw,160px)] pt-10 cmp:pt-[clamp(80px,10vw,160px)]">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-center gap-[clamp(48px,6vw,104px)]">
        <div data-reveal="0">
          <h2 className="mb-0 mt-[18px] font-display text-[clamp(46px,5.6vw,98px)] font-normal leading-[.98] [text-wrap:balance]">
            <Accent text={pageText("home", "scanTitle")} />
          </h2>
          <p className="mb-0 mt-[22px] max-w-[520px] text-lg leading-[1.65] text-muted [text-wrap:pretty]">
            <Lines text={pageText("home", "scanText")} />
          </p>
          <form onSubmit={onSubmit} className="mt-9 max-w-[560px]">
            <label htmlFor="barcode-in" className="mb-2.5 block text-sm font-bold">
              {t("מספר ברקוד או שם המוצר")}
            </label>
            <div className="flex gap-2.5">
              <input
                id="barcode-in"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value.slice(0, 60))}
                type="search"
                enterKeyHint="search"
                placeholder="7290000123456"
                autoComplete="off"
                className="h-16 min-w-0 flex-1 rounded-[18px] border-[1.5px] border-ink/[.18] bg-white px-[22px] text-start text-[20px] text-ink outline-none placeholder:font-mono placeholder:tracking-[.14em] placeholder:text-ink/30 focus:border-blue"
              />
              <button
                type="submit"
                disabled={!barcode.trim()}
                className="flex h-16 flex-none cursor-pointer items-center gap-2.5 rounded-[18px] border-none bg-accent px-[30px] text-[17px] font-bold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-accent"
              >
                {t("בדיקה")} <span aria-hidden="true">{t("←")}</span>
              </button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => setCamera(true)}
                className="flex h-12 cursor-pointer items-center gap-2.5 rounded-full border-[1.5px] border-ink bg-transparent px-5 text-[15px] font-bold text-ink hover:bg-ink hover:text-white"
              >
                <span aria-hidden="true" className="h-3 w-4 rounded-[3px] border-2 border-current" />
                {t("סריקה במצלמה")}
              </button>
            </div>
          </form>
          <ol className="m-0 mt-12 grid max-w-[560px] list-none grid-cols-3 gap-4 p-0" />
        </div>

        <div data-reveal="150" className="relative -mx-[calc(20px-2.5vw)] grid max-[1037px]:order-first cmp:mx-0 min-h-[clamp(280px,30vw,450px)] place-items-center overflow-hidden rounded-[36px] bg-blue px-4 py-6 cmp:px-6 cmp:py-8">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px)",
              backgroundSize: "44px 44px",
            }}
          />
          <div className="relative w-[min(100%,400px)] p-[18px] cmp:w-[min(84%,400px)] cmp:p-[26px]">
            {CORNERS.map((c) => (
              <span key={c} aria-hidden="true" className={`absolute h-11 w-11 border-white ${c}`} />
            ))}
            <div className="rounded-[18px] bg-white px-4 pb-3.5 pt-4 cmp:px-6 cmp:pb-[18px] cmp:pt-6 shadow-[0_30px_60px_-24px_rgba(5,11,30,.6)]">
              <div aria-hidden="true" className="relative h-[84px] [direction:ltr] cmp:h-[clamp(110px,10vw,150px)]">
                <div className="flex h-full">
                  {bars.map((b, i) => (
                    <span key={i} className={b.dark ? "bg-ink" : "bg-transparent"} style={{ flex: b.f }} />
                  ))}
                </div>
                <span ref={laserRef} className="pointer-events-none absolute -end-3.5 -start-3.5 top-0 h-0">
                  <span className="absolute inset-x-0 bottom-0 h-11 bg-[linear-gradient(0deg,rgba(255,90,60,.28),rgba(255,90,60,0))]" />
                  <span className="absolute inset-x-0 top-[-1px] h-0.5 rounded-sm bg-[#FF5A3C] shadow-[0_0_12px_3px_rgba(255,90,60,.75),0_0_40px_8px_rgba(208,65,40,.35)]" />
                </span>
              </div>
              <div className="mt-2 whitespace-nowrap text-center font-mono text-[13px] tracking-[.2em] [direction:ltr] cmp:text-[15px] cmp:tracking-[.3em]">{t(shown)}</div>
            </div>
          </div>

        </div>
      </div>
      {camera && (
        <Suspense fallback={null}>
          <BarcodeScanner
            onClose={() => setCamera(false)}
            onResult={(code) => {
              setCamera(false);
              search(code);
            }}
          />
        </Suspense>
      )}
    </section>
  );
}
