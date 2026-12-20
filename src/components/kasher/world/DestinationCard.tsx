import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { Destination } from "@/data/destinations";
import { PRODUCTS } from "@/data/products";
import { asset } from "../data";
import { countryPath } from "./paths";
import { citiesWithRestaurants, restaurantsIn } from "./search";
import { t, tf, T } from "@/i18n";

const DOTS = `url(${asset("images/world-dots.svg")})`;

/** The place's photo, or the dotted world map centred on it with a pin. */
function DestinationImage({ d }: { d: Destination }) {
  if (d.img) return <img src={asset(d.img)} alt={tf("נוף ב{a}", { a: t(d.name), in: T.at(d.name) })} loading="lazy" className="h-full w-full object-cover" />;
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
 * One destination. The whole card links to the country page; with restaurants it shows the counts,
 * otherwise a line saying the guide is being prepared.
 */
export function DestinationCard({ d, highlight }: { d: Destination; highlight?: string }) {
  const rests = restaurantsIn(d.name);
  const products = PRODUCTS.filter((p) => p.country === d.name).length;
  const cities = citiesWithRestaurants(d.name);
  const live = rests.length > 0;

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-[24px] bg-paper/50 p-2.5 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)] focus-within:-translate-y-1 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(12,23,51,.45)]",
        highlight && "ring-2 ring-blue ring-offset-2",
      )}
    >
      {/* The whole card is one link to the country page. */}
      <Link
        to={countryPath(d)}
        aria-label={t(d.name)}
        className="absolute inset-0 z-[2] rounded-[24px] outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-accent"
      />
      <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-ink">
        <div className="h-full w-full transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]">
          <DestinationImage d={d} />
        </div>
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
        <span aria-hidden="true" className="absolute end-4 top-3.5 font-mono text-xs font-bold tracking-[.14em] text-white/85">
          {d.code}
        </span>
        <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-3">
          <h3 className="m-0 font-display text-[clamp(34px,3vw,44px)] font-normal leading-[.95] text-white">
            {t(d.name)}
          </h3>
          <span className="mb-1 text-[13px] text-white/75">{t(d.en)}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        {live ? (
          <dl className="m-0 flex gap-5">
            <div className="flex flex-col-reverse">
              <dt className="mt-1 text-[13px] text-muted">{t("מסעדות")}</dt>
              <dd className="m-0 font-display text-[30px] leading-none">{rests.length}</dd>
            </div>
            {products > 0 && (
              <div className="flex flex-col-reverse">
                <dt className="mt-1 text-[13px] text-muted">{t("מוצרים מאושרים")}</dt>
                <dd className="m-0 font-display text-[30px] leading-none">{t(products)}</dd>
              </div>
            )}
            <div className="flex flex-col-reverse">
              <dt className="mt-1 text-[13px] text-muted">{t("ערים")}</dt>
              <dd className="m-0 font-display text-[30px] leading-none">{cities.length}</dd>
            </div>
          </dl>
        ) : (
          <p className="m-0 text-[15px] leading-[1.55] text-muted [text-wrap:pretty]">{t(d.blurb)}</p>
        )}

      </div>
    </article>
  );
}
