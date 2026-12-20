import { Link } from "react-router-dom";
import type { Restaurant } from "@/data/restaurants";
import { RestaurantImage } from "./RestaurantImage";
import { TypeTag } from "./tags";
import { restaurantPath } from "./paths";
import { t } from "@/i18n";

/** The whole card links to the restaurant's page (the title's link is stretched over it). */
export function RestaurantCard({ r, headingLevel = 3, distance }: { r: Restaurant; headingLevel?: 2 | 3; /** "1.2 ק״מ ממך", from "near me". */ distance?: string }) {
  const H = `h${headingLevel}` as const;
  return (
    <article className="group relative flex flex-col rounded-[24px] bg-paper/50 p-2.5 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)] focus-within:-translate-y-1 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(12,23,51,.45)]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[18px]">
        <div className="h-full w-full transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]">
          <RestaurantImage r={r} />
        </div>
        {r.authority === "vaad" && (
          <span className="absolute start-3 top-3 inline-flex h-7 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-normal text-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {t("בפיקוח פעיל")}
          </span>
        )}
        {r.status === "בבדיקה" && (
          <span className="absolute end-3 top-3 inline-flex h-7 items-center rounded-full bg-accent px-3 text-xs font-bold text-white">{t("בבדיקה")}</span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3 pb-2 pt-5">
        <div className="text-[13px] text-muted">
          {t(r.country)} · {t(r.city)}
          {distance && <span className="font-bold text-blue"> · {t(distance)}</span>}
        </div>
        <H className="mb-0 mt-2 font-body text-[22px] font-bold leading-[1.25] [text-wrap:balance]">
          <Link
            to={restaurantPath(r)}
            className="text-ink outline-none after:absolute after:inset-0 after:rounded-[24px] after:content-[''] hover:text-ink focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-offset-[3px] focus-visible:after:outline-accent"
          >
            {t(r.name)}
          </Link>
        </H>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <TypeTag type={r.type} />
          <span
            aria-hidden="true"
            className="inline-flex flex-none items-center gap-2 text-[15px] font-normal text-ink transition-colors duration-[250ms] group-hover:text-blue [&>span]:transition-transform [&>span]:duration-300 group-hover:[&>span]:-translate-x-1 ltr:group-hover:[&>span]:translate-x-1"
          >
            {t("לעמוד המסעדה")} <span>{t("←")}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
