import { useCallback, useState } from "react";
import { Lines, PageTitle } from "../PageText";
import { pageText } from "@/data/pages";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { KASHRUT_UPDATES, UPDATE_KINDS, type KashrutUpdate, type UpdateKind } from "@/data/kashrut-updates";
import { RESTAURANTS } from "@/data/restaurants";
import { restaurantPath } from "../restaurants/paths";
import { SiteLink } from "../SiteLink";
import { MediaViewer } from "../MediaViewer";
import { asset } from "../data";
import { ZoomIn } from "lucide-react";
import { t, tf } from "@/i18n";

const KIND_LABEL = Object.fromEntries(UPDATE_KINDS.map((k) => [k.id, k.label])) as Record<UpdateKind, string>;

/** Good news in blue, a suspension in amber, removals and warnings in the accent red. */
const KIND_STYLE: Record<UpdateKind, { badge: string; bar: string }> = {
  new: { badge: "bg-blue text-white", bar: "bg-blue" },
  renewal: { badge: "bg-tint text-blue", bar: "bg-sky" },
  suspension: { badge: "bg-[#FCEBC4] text-[#7A4B00]", bar: "bg-[#E9A621]" },
  removal: { badge: "bg-accent text-white", bar: "bg-accent" },
  warning: { badge: "border-[1.5px] border-accent bg-white text-accent", bar: "bg-accent" },
};

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(+d) ? iso : d.toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "numeric" });
};

const imgUrl = (src: string) => (/^(https?:|data:)/.test(src) ? src : asset(src.replace(/^\//, "")));

/** Small thumbnails under the notice; a click opens the picture full size. */
function UpdateImages({ images, name }: { images: string[]; name: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const close = useCallback(() => setOpen(null), []);
  return (
    <>
      <ul className="m-0 mt-4 flex list-none flex-wrap gap-2.5 p-0">
        {images.map((src, i) => (
          <li key={src}>
            <button
              type="button"
              onClick={() => setOpen(imgUrl(src))}
              aria-label={tf("הגדלת תמונה {a} של {b}", { a: t(i + 1), b: t(name) })}
              className="group relative block h-[96px] w-[96px] cursor-zoom-in overflow-hidden rounded-[14px] border-0 bg-white p-0 cmp:h-[112px] cmp:w-[112px]"
            >
              <img src={imgUrl(src)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]" />
              <span aria-hidden="true" className="absolute bottom-1.5 end-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-ink shadow">
                <ZoomIn size={14} strokeWidth={2} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open && <MediaViewer media={{ title: name, image: open }} onClose={close} />}
    </>
  );
}

function UpdateCard({ u }: { u: KashrutUpdate }) {
  const r = u.business.restaurantId ? RESTAURANTS.find((x) => x.id === u.business.restaurantId) : undefined;
  const place = [u.business.type, [u.business.city, u.business.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
  const style = KIND_STYLE[u.kind];
  return (
    <li data-reveal className="relative overflow-hidden rounded-[24px] bg-paper">
      <span aria-hidden="true" className={cn("absolute inset-y-0 start-0 w-1.5", style.bar)} />
      <article className="grid grid-cols-1 gap-x-10 gap-y-4 px-[clamp(20px,2.6vw,40px)] py-[clamp(20px,2.2vw,32px)] cmp:grid-cols-[150px_minmax(0,1fr)_minmax(0,260px)]">
        <div className="flex flex-row items-center gap-3 cmp:flex-col cmp:items-start">
          <span className={cn("inline-flex h-8 items-center rounded-full px-3.5 text-sm font-bold", style.badge)}>{t(KIND_LABEL[u.kind])}</span>
          <time dateTime={u.date} className="text-sm font-bold tabular-nums text-muted">
            {fmtDate(u.date)}
          </time>
        </div>
        <div>
          <h3 className="m-0 font-display text-[clamp(28px,2.4vw,38px)] font-normal leading-[1.02]">
            {r ? (
              <Link to={restaurantPath(r)} className="text-ink hover:text-blue">
                {t(u.business.name)}
              </Link>
            ) : (
              u.business.name
            )}
          </h3>
          {place && <p className="mb-0 mt-1.5 text-[15px] text-muted">{t(place)}</p>}
          <p className="mb-0 mt-3 text-[17px] leading-[1.65] text-ink [text-wrap:pretty]">{t(u.text)}</p>
          {u.images && u.images.length > 0 && <UpdateImages images={u.images} name={u.business.name} />}
        </div>
        <div className="border-t border-ink/[.12] pt-4 cmp:border-s cmp:border-t-0 cmp:ps-6 cmp:pt-0">
          <p className="m-0 text-sm text-muted">{t("פורסם על ידי")}</p>
          <p className="mb-0 mt-1 text-[16px] font-bold leading-snug text-ink">{t(u.publisher)}</p>
        </div>
      </article>
    </li>
  );
}

export function KashrutUpdates() {
  const [kind, setKind] = useState<UpdateKind | "all">("all");
  const all = [...KASHRUT_UPDATES].sort((a, b) => b.date.localeCompare(a.date));
  const list = kind === "all" ? all : all.filter((u) => u.kind === kind);
  const chips: { id: UpdateKind | "all"; label: string }[] = [{ id: "all", label: "הכול" }, ...UPDATE_KINDS];

  return (
    <section data-screen-label="Kashrut updates" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,7vw,112px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
        <nav aria-label={t("פירורי לחם")} data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            {t("דף הבית")}
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            {t("עדכוני כשרות")}
          </span>
        </nav>

        <div className="mt-[clamp(28px,4vw,64px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <h1 className="m-0 font-display text-[clamp(68px,11vw,196px)] font-normal leading-[.86]">
            <span className="block overflow-hidden pb-[.06em]">
              <span data-line className="block">
                <PageTitle page="updates" />
              </span>
            </span>
          </h1>
          <p data-hero-in="100" className="m-0 w-[min(100%,460px)] text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">
            <Lines text={pageText("updates", "intro")} />
          </p>
        </div>

        <div data-reveal="0" role="group" aria-label={t("סינון לפי סוג עדכון")} className="mt-[clamp(40px,5vw,80px)] flex flex-wrap gap-2">
          {chips.map((c) => {
            const on = c.id === kind;
            const count = c.id === "all" ? all.length : all.filter((u) => u.kind === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setKind(c.id)}
                className={cn(
                  "inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] px-5 text-[15px] transition-colors duration-200",
                  on ? "border-ink bg-ink text-white" : "border-ink/20 bg-transparent text-ink hover:border-ink",
                )}
              >
                {t(c.label)}
                <span className={cn("tabular-nums text-sm", on ? "text-mist" : "text-muted")}>{count}</span>
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="sr-only">
          {t("מוצגים")} {list.length} {t("עדכונים")}
        </p>

        {list.length > 0 ? (
          <ol className="m-0 mt-[clamp(20px,2.4vw,32px)] grid list-none gap-3 p-0">
            {list.map((u) => (
              <UpdateCard key={u.id} u={u} />
            ))}
          </ol>
        ) : (
          <div
            data-reveal
            className="mt-[clamp(20px,2.4vw,32px)] flex items-center gap-3 rounded-[24px] bg-paper px-[clamp(20px,2.6vw,40px)] py-7 text-[17px] text-muted"
          >
            <span aria-hidden="true" className="h-2 w-2 flex-none rounded-full bg-blue" />
            {kind === "all" ? t("אין עדכוני כשרות כרגע.") : tf("אין כרגע עדכונים מסוג \"{a}\".", { a: t(KIND_LABEL[kind]) })}
          </div>
        )}

        <div
          data-reveal="0"
          className="-mx-[calc(20px-2.5vw)] mt-[clamp(56px,6vw,96px)] flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-[28px] bg-ink p-[clamp(20px,2.6vw,40px)] text-white cmp:mx-0"
        >
          <div className="max-w-[620px]">
            <h2 className="m-0 font-display text-[clamp(32px,2.8vw,44px)] font-normal leading-none">{t("ראיתם משהו חשוד?")}</h2>
            <p className="mb-0 mt-3 text-[17px] leading-[1.65] text-mist [text-wrap:pretty]">
              {t("תעודה שנראית לא תקינה, עסק שמציג כשרות שלא בתוקף או כל דבר שמעורר ספק. דווחו לנו ונבדוק.")}
            </p>
          </div>
          <a
            href="https://wa.me/35794305152"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[52px] items-center gap-2.5 rounded-full bg-accent px-[26px] text-base text-white hover:bg-accent-hover hover:text-white"
          >
            {t("דיווח בוואטסאפ")} <span aria-hidden="true">{t("←")}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
