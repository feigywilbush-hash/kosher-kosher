import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { Destination } from "@/data/destinations";
import { PRODUCTS } from "@/data/products";
import { asset } from "../data";
import { SiteLink } from "../SiteLink";
import { presetDirectoryCountry } from "../restaurants/Directory";
import { citiesWithRestaurants, restaurantsIn } from "./search";

const DOTS = `url(${asset("images/world-dots.svg")})`;

/** The place's photo, or the dotted world map centred on it with a pin. */
function DestinationImage({ d }: { d: Destination }) {
  if (d.img) return <img src={asset(d.img)} alt="" loading="lazy" className="h-full w-full object-cover" />;
  const [px, py] = d.pos;
  return (
    <div aria-hidden="true" className="relative h-full w-full overflow-hidden bg-ink">
      <div className="absolute" style={{ width: "340%", aspectRatio: "1800 / 690", left: "50%", top: "50%", transform: `translate(-${px}%, -${py}%)` }}>
        <div className="absolute inset-0 bg-sky opacity-50" style={{ WebkitMaskImage: DOTS, maskImage: DOTS, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }} />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(12,23,51,0)_0,rgba(12,23,51,.55)_75%)]" />
      <span className="absolute left-1/2 top-1/2 -ml-[60px] -mt-[60px] h-[120px] w-[120px] rounded-full border-[1.5px] border-dashed border-sky/30" />
      <span className="kk-pin absolute left-1/2 top-1/2 -ml-1.5 -mt-1.5 h-3 w-3 rounded-full bg-accent shadow-[0_0_0_3px_rgba(12,23,51,.9)]" />
    </div>
  );
}

/**
 * One destination. With restaurants on the ground the card opens the restaurants list preset to the country;
 * otherwise it says the guide is being prepared and points to the rabbi.
 */
export function DestinationCard({ d, highlight }: { d: Destination; highlight?: string }) {
  const navigate = useNavigate();
  const rests = restaurantsIn(d.name);
  const products = PRODUCTS.filter((p) => p.country === d.name).length;
  const cities = citiesWithRestaurants(d.name);
  const live = rests.length > 0;
  const vaad = rests.filter((r) => r.authority === "vaad").length;

  const toRestaurants = (e: React.MouseEvent) => {
    e.preventDefault();
    presetDirectoryCountry(d.name);
    navigate("/restaurants");
  };

  // Cities with places first (with counts), then the other known cities.
  const cityLine = [
    ...cities.map(([c, n]) => ({ c, n })),
    ...d.cities.filter((c) => !cities.some(([x]) => x === c.name)).map((c) => ({ c: c.name, n: 0 })),
  ].slice(0, 4);

  if (!live)
    return (
      <article className={cn("group relative flex items-center gap-4 rounded-[22px] bg-paper/50 p-2.5 pe-4", highlight && "ring-2 ring-blue ring-offset-2")}>
        <div className="relative aspect-square w-[clamp(84px,7vw,104px)] flex-none overflow-hidden rounded-[16px] bg-ink">
          <DestinationImage d={d} />
          <span aria-hidden="true" className="absolute bottom-2 left-2.5 font-mono text-[11px] font-bold tracking-[.14em] text-white/85">
            {d.code}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="m-0 font-display text-[30px] font-normal leading-none">{d.name}</h3>
            <span className="inline-flex h-6 flex-none items-center gap-1.5 rounded-full bg-white px-2.5 text-[12px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-sky" />
              המדריך בהכנה
            </span>
          </div>
          <div className="truncate text-[13px] text-muted">{d.cities.map((c) => c.name).join(" · ")}</div>
          <SiteLink
            to="/qa"
            className="mt-1 inline-flex w-fit items-center gap-2 text-[14px] text-ink outline-none after:absolute after:inset-0 after:rounded-[22px] after:content-[''] hover:text-blue focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-offset-[3px] focus-visible:after:outline-accent"
          >
            שאלו את הרב לפני הנסיעה <span aria-hidden="true">←</span>
          </SiteLink>
        </div>
      </article>
    );

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-[24px] bg-paper/50 p-2.5 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)] focus-within:-translate-y-1 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(12,23,51,.45)]",
        highlight && "ring-2 ring-blue ring-offset-2",
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-ink">
        <div className="h-full w-full transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]">
          <DestinationImage d={d} />
        </div>
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
        <span
          className={cn(
            "absolute right-3 top-3 inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-normal",
            live ? "bg-white text-ink" : "bg-ink/70 text-white backdrop-blur",
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", live ? "bg-accent" : "bg-sky")} />
          {live ? (vaad ? "בפיקוח פעיל" : "מקומות מומלצים") : "המדריך בהכנה"}
        </span>
        <span aria-hidden="true" className="absolute left-4 top-3.5 font-mono text-xs font-bold tracking-[.14em] text-white/85">
          {d.code}
        </span>
        <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-3">
          <h3 className="m-0 font-display text-[clamp(34px,3vw,44px)] font-normal leading-[.95] text-white">
            {live ? (
              <a
                href="/restaurants"
                onClick={toRestaurants}
                className="text-white outline-none after:absolute after:inset-0 after:rounded-[24px] after:content-[''] hover:text-white focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-offset-[3px] focus-visible:after:outline-accent"
              >
                {d.name}
              </a>
            ) : (
              d.name
            )}
          </h3>
          <span className="mb-1 text-[13px] text-white/75">{d.en}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-3 pb-2 pt-4">
        {live ? (
          <dl className="m-0 flex gap-5">
            <div>
              <dt className="text-[13px] text-muted">מסעדות</dt>
              <dd className="m-0 mt-0.5 font-display text-[30px] leading-none">{rests.length}</dd>
            </div>
            {products > 0 && (
              <div>
                <dt className="text-[13px] text-muted">מוצרים מאושרים</dt>
                <dd className="m-0 mt-0.5 font-display text-[30px] leading-none">{products}</dd>
              </div>
            )}
            <div>
              <dt className="text-[13px] text-muted">ערים</dt>
              <dd className="m-0 mt-0.5 font-display text-[30px] leading-none">{cities.length}</dd>
            </div>
          </dl>
        ) : (
          <p className="m-0 text-[15px] leading-[1.55] text-muted [text-wrap:pretty]">{d.blurb}</p>
        )}

        <ul aria-label="ערים" className="m-0 mt-4 flex list-none flex-wrap gap-1.5 p-0">
          {cityLine.map(({ c, n }) => (
            <li
              key={c}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[13px]",
                n ? "bg-white text-ink" : "bg-transparent text-muted ring-1 ring-inset ring-soft",
                highlight === c && "bg-blue text-white",
              )}
            >
              {c}
              {n > 0 && <span className={cn("font-mono text-[11px]", highlight === c ? "text-white/70" : "text-muted")}>{n}</span>}
            </li>
          ))}
        </ul>

        <div className="relative z-[1] mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
          {live ? (
            <>
              <span
                aria-hidden="true"
                className="inline-flex items-center gap-2 text-[15px] font-normal text-ink transition-colors duration-[250ms] group-hover:text-blue [&>span]:transition-transform [&>span]:duration-300 group-hover:[&>span]:-translate-x-1"
              >
                למסעדות ב{d.name} <span>←</span>
              </span>
              {products > 0 && (
                <SiteLink to="/products" className="relative z-[2] text-[14px] text-muted underline underline-offset-4 hover:text-blue">
                  מוצרים לסופר
                </SiteLink>
              )}
            </>
          ) : (
            <SiteLink
              to="/qa"
              className="inline-flex items-center gap-2 text-[15px] font-normal text-ink hover:text-blue [&>span]:transition-transform [&>span]:duration-300 hover:[&>span]:-translate-x-1"
            >
              שאלו את הרב לפני הנסיעה <span aria-hidden="true">←</span>
            </SiteLink>
          )}
        </div>
      </div>
    </article>
  );
}
