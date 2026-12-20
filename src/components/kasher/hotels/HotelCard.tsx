import { BedDouble, Globe, MapPin, MessageCircle, Phone, Star } from "lucide-react";
import type { Hotel } from "@/data/hotels";
import { RESTAURANTS } from "@/data/restaurants";
import { asset } from "../data";
import { SiteLink } from "../SiteLink";
import { restaurantPath } from "../restaurants/paths";
import { TypeTag } from "../restaurants/tags";
import { t, tf } from "@/i18n";

const iconBtn =
  "grid h-11 w-11 flex-none place-items-center rounded-full bg-white text-ink transition-colors duration-[250ms] hover:bg-ink hover:text-white";

export function HotelCard({ h }: { h: Hotel }) {
  const inside = (h.restaurantIds ?? []).map((id) => RESTAURANTS.find((r) => r.id === id)).filter((r) => r != null);
  const wa = h.whatsapp?.replace(/\D/g, "");
  return (
    <article className="flex flex-col rounded-[24px] bg-paper/50 p-2.5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-ink">
        {h.img ? (
          <img src={asset(h.img)} alt={t(h.name)} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_40%,#1d2d5c_0,#0c1733_75%)] text-sky">
            <BedDouble size={56} strokeWidth={1.2} aria-hidden="true" />
          </div>
        )}
        <span className="absolute start-3 top-3 inline-flex h-7 items-center gap-1.5 rounded-full bg-white px-3 text-xs text-ink">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          {t(h.kosherScope)}
        </span>
        {h.stars ? (
          <span className="absolute end-3 top-3 inline-flex h-7 items-center gap-0.5 rounded-full bg-ink/70 px-2.5 text-white backdrop-blur" aria-label={tf("{a} כוכבים", { a: t(h.stars) })}>
            {Array.from({ length: h.stars }, (_, i) => (
              <Star key={i} size={12} fill="currentColor" aria-hidden="true" />
            ))}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-2 pt-5">
        <div className="text-[13px] text-muted">
          {t(h.country)} · {t(h.city)}
          {h.level === "מהדרין" && t(" · מהדרין")}
        </div>
        <h3 className="mb-0 mt-2 font-body text-[22px] font-bold leading-[1.25] [text-wrap:balance]">{t(h.name)}</h3>
        {h.supervisor && <p className="mb-0 mt-2 text-[14px] leading-[1.5] text-muted">{t("בכשרות")} {t(h.supervisor)}</p>}
        {h.description && <p className="mb-0 mt-2 text-[15px] leading-[1.6] text-muted [text-wrap:pretty]">{t(h.description)}</p>}
        {h.address && (
          <p className="mb-0 mt-2 flex items-start gap-1.5 text-[14px] text-muted" dir="auto">
            <MapPin size={15} aria-hidden="true" className="mt-0.5 flex-none text-accent" />
            {t(h.address)}
          </p>
        )}
        {inside.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {inside.map((r) => (
              <SiteLink key={r.id} to={restaurantPath(r)} className="inline-flex h-8 items-center rounded-full bg-tint px-3 text-[13px] text-ink hover:bg-ink hover:text-white">
                {t(r.name)} {t("←")}
              </SiteLink>
            ))}
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
          {h.type && <TypeTag type={h.type} />}
          {h.website && (
            <a href={h.website} target="_blank" rel="noopener noreferrer" aria-label={tf("האתר של {a}", { a: t(h.name) })} className={iconBtn}>
              <Globe size={18} aria-hidden="true" />
            </a>
          )}
          {h.phone && (
            <a href={`tel:${h.phone.replace(/[^\d+]/g, "")}`} aria-label={tf("חיוג ל{a}", { a: t(h.name) })} className={iconBtn}>
              <Phone size={18} aria-hidden="true" />
            </a>
          )}
          {wa && (
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" aria-label={tf("וואטסאפ ל{a}", { a: t(h.name) })} className={iconBtn}>
              <MessageCircle size={18} aria-hidden="true" />
            </a>
          )}
          {h.maps && (
            <a href={h.maps} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-[15px] text-white hover:bg-blue">
              <MapPin size={17} aria-hidden="true" /> {t("ניווט")}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
