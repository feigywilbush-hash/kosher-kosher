import { memo } from "react";
import { BadgeCheck, ShieldCheck, Store } from "lucide-react";
import { cn } from "@/lib/utils";
import { levelLabel, productAuthority, productLevel, type Product } from "@/data/products";
import { SUPERMARKETS } from "@/data/supermarkets";
import { asset } from "../data";
import { t } from "@/i18n";

/** Chains that sell the product: its own list, or the chains its notes name. */
export const productStores = (p: Product) =>
  p.stores?.length ? p.stores : SUPERMARKETS.filter((c) => p.country === c.country && p.notes.some((n) => n.includes(c.productKeyword))).map((c) => c.name);

/** Notes the card already says in its own lines (level, Passover). */
const HIDDEN_NOTES = new Set(["לימות השנה בלבד", "לא לפסח", "כשרות רגילה"]);

const TYPE_STYLE: Record<Product["kosherType"], { chip: string; dot: string }> = {
  "חלבי": { chip: "bg-dairy-bg text-blue", dot: "bg-blue" },
  "פרווה": { chip: "bg-parve-bg text-navy", dot: "bg-navy" },
  "בשרי": { chip: "bg-meat-bg text-meat", dot: "bg-meat" },
};

/** Photo on the right, details on the left. */
export const ProductCard = memo(function ProductCard({ p }: { p: Product }) {
  const stores = productStores(p);
  // Notes that only name a chain are shown in the "where to buy" line instead.
  const notes = p.notes.filter((n) => !HIDDEN_NOTES.has(n) && !/^(סופר )?(Makro|Tops)( ו-(Makro|Tops))?$/.test(n));
  const mehadrin = productLevel(p) === "מהדרין";
  const auth = productAuthority(p);
  return (
    <article className="group flex h-full gap-3 rounded-[24px] bg-paper/50 p-2.5 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(12,23,51,.45)] cmp:gap-4">
      {/* Fixed square frame: every photo is contained and centred, whatever the pack shape. */}
      <div className="relative min-h-[150px] w-[38%] max-w-[190px] flex-none self-stretch overflow-hidden rounded-[18px] bg-white">
        <img
          src={asset(p.image)}
          alt={p.brand ? `${t(p.name)}, ${p.brand}` : t(p.name)}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-contain p-[8%] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.05]"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col py-4 pe-1.5 cmp:py-5">
        <div className="truncate text-[13px] text-muted">
          {t(p.category)} · {t(p.country)}
        </div>
        <h3 className="mb-0 mt-1.5 line-clamp-2 font-body text-[18px] font-bold leading-[1.25] [text-wrap:balance] cmp:text-[19px]">{t(p.name)}</h3>
        {p.brand && (
          <div className="mt-0.5 truncate text-right text-[14px] text-muted" dir="auto">
            {t(p.brand)}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px]",
              mehadrin ? "bg-ink text-white" : "bg-tint text-ink",
            )}
          >
            <BadgeCheck size={14} aria-hidden="true" className={mehadrin ? "text-accent" : "text-blue"} />
            {t(levelLabel(p))}
          </span>
          <span className={cn("inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px]", TYPE_STYLE[p.kosherType].chip)}>
            <span className={cn("h-[7px] w-[7px] rounded-full", TYPE_STYLE[p.kosherType].dot)} />
            {t(p.kosherType)}
          </span>
        </div>

        <dl className="mb-0 mt-3 grid gap-1 text-[13px] leading-[1.4]">
          <div className="flex min-w-0 items-center gap-1.5">
            <ShieldCheck size={14} aria-hidden="true" className="flex-none text-muted" />
            <dt className="text-muted">{t(auth.label)}:</dt>
            <dd className="m-0 truncate text-ink" dir="auto">
              {t(auth.value)}
            </dd>
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <Store size={14} aria-hidden="true" className="flex-none text-muted" />
            <dt className="text-muted">{t("איפה קונים:")}</dt>
            <dd className={cn("m-0 truncate", stores.length ? "text-ink" : "text-muted")} dir="auto">
              {stores.length ? stores.join(", ") : t("עוד לא עודכן")}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("ms-[3px] me-[3px] h-2 w-2 flex-none rounded-full", p.passover ? "bg-[#1E9E5A]" : "bg-accent")} />
            <dt className="sr-only">{t("פסח:")}</dt>
            <dd className={cn("m-0", p.passover ? "text-[#1E7E4A]" : "text-ink")}>{p.passover ? t("כשר לפסח") : t("לא לפסח")}</dd>
          </div>
        </dl>

        {notes.length > 0 && (
          <div className="mt-auto pt-3">
            <span title={notes.map((x) => t(x)).join(" · ")} className="inline-flex h-7 max-w-full items-center rounded-full border border-ink/[.12] px-2.5 text-[12px] text-muted">
              <span className="truncate">{t(notes[0])}</span>
              {notes.length > 1 && <span className="ms-1 flex-none font-body tabular-nums text-[11px]">+{notes.length - 1}</span>}
            </span>
          </div>
        )}
      </div>
    </article>
  );
});
