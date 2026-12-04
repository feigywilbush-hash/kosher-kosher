import { memo } from "react";
import { cn } from "@/lib/utils";
import type { Product } from "@/data/products";
import { asset } from "../data";

/** The "year-round only" note applies to the whole list, so it's shown once above the grid. */
const HIDDEN_NOTES = new Set(["לימות השנה בלבד"]);

const TYPE_STYLE: Record<Product["kosherType"], { chip: string; dot: string }> = {
  "חלבי": { chip: "bg-dairy-bg text-blue", dot: "bg-blue" },
  "פרווה": { chip: "bg-parve-bg text-navy", dot: "bg-navy" },
  "בשרי": { chip: "bg-meat-bg text-meat", dot: "bg-meat" },
};

export const ProductCard = memo(function ProductCard({ p }: { p: Product }) {
  const notes = p.notes.filter((n) => !HIDDEN_NOTES.has(n));
  return (
    <article className="group flex h-full flex-col rounded-[24px] bg-paper/50 p-2.5 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(12,23,51,.45)]">
      {/* Fixed square frame: every photo is contained and centred, so the grid stays even whatever the pack shape. */}
      <div className="relative aspect-square overflow-hidden rounded-[18px] bg-white">
        <img
          src={asset(p.image)}
          alt={p.brand ? `${p.name}, ${p.brand}` : p.name}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-contain p-[12%] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.05]"
        />
        {p.certification && (
          <span className="absolute right-3 top-3 inline-flex h-7 items-center rounded-full bg-paper px-3 font-body tabular-nums text-xs text-ink">{p.certification}</span>
        )}
        {/* Desktop: the meat/dairy/parve tag sits on the photo's top-left corner (on phones it stays under the name). */}
        <span className={cn("absolute left-3 top-3 hidden h-7 items-center gap-2 whitespace-nowrap rounded-full px-3 text-[13px] cmp:inline-flex", TYPE_STYLE[p.kosherType].chip)}>
          <span className={cn("h-[7px] w-[7px] rounded-full", TYPE_STYLE[p.kosherType].dot)} />
          {p.kosherType}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-3 pb-2 pt-5">
        <div className="truncate text-[13px] text-muted">
          {p.category} · {p.country}
        </div>
        {/* Two-line slot keeps titles aligned across a row. */}
        <h3 className="mb-0 mt-2 line-clamp-2 font-body cmp:min-h-[2.5em] text-[17px] font-bold cmp:text-[20px] leading-[1.25] [text-wrap:balance]">{p.name}</h3>
        <div className="mt-1 h-[1.4em] truncate text-right text-[15px] text-muted" dir="auto">
          {p.brand}
        </div>
        <div className={cn("mt-auto flex min-h-[32px] items-center gap-2 pt-4", !notes.length && "cmp:hidden")}>
          <span className={cn("inline-flex h-8 cmp:hidden flex-none items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-sm", TYPE_STYLE[p.kosherType].chip)}>
            <span className={cn("h-[7px] w-[7px] rounded-full", TYPE_STYLE[p.kosherType].dot)} />
            {p.kosherType}
          </span>
          {notes.slice(0, 1).map((n) => (
            <span key={n} title={notes.join(" · ")} className="flex h-8 min-w-0 items-center rounded-full border border-ink/[.12] px-3 text-[13px] text-muted">
              <span className="truncate">{n}</span>
              {notes.length > 1 && <span className="ms-1 flex-none font-body tabular-nums text-[11px]">+{notes.length - 1}</span>}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
});
