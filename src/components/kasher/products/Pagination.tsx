import { cn } from "@/lib/utils";
import { t, tf } from "@/i18n";

/** 1 … 4 5 6 … 12: first, last, and the pages around the current one. */
function pages(cur: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, cur - 1, cur, cur + 1].filter((n) => n >= 1 && n <= total));
  const list = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  list.forEach((n, i) => {
    if (i && n - list[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

const btn = "grid h-11 min-w-11 cursor-pointer place-items-center rounded-full border-none px-3 font-body text-lg tabular-nums cmp:h-12 cmp:min-w-12 cmp:text-xl transition-colors duration-[250ms]";
const arrow = "grid h-12 w-10 cursor-pointer place-items-center border-none bg-transparent p-0 font-body text-[28px] leading-none text-ink transition-colors duration-[250ms] hover:text-blue disabled:cursor-default disabled:text-ink/25 disabled:hover:text-ink/25";

export function Pagination({ page, total, onChange, label = "מעבר בין עמודי המוצרים", compact = false }: { page: number; total: number; onChange: (p: number) => void; label?: string; /** Smaller arrows with a little air next to the numbers. */ compact?: boolean }) {
  if (total < 2) return null;
  return (
    <nav aria-label={t(label)} className="mt-[clamp(32px,3.6vw,56px)] flex items-center justify-center gap-1 cmp:gap-1.5">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label={t("העמוד הקודם")} className={cn(arrow, compact && "me-2 w-8 text-[22px]")}>
        <span aria-hidden="true">{t("→")}</span>
      </button>
      {pages(page, total).map((n, i) =>
        n === "…" ? (
          <span key={`gap${i}`} aria-hidden="true" className="px-1 text-lg text-muted">
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={tf("עמוד {a}", { a: t(n) })}
            aria-current={n === page ? "page" : undefined}
            className={cn(btn, n === page ? "bg-ink text-white" : "bg-transparent text-ink hover:bg-paper")}
          >
            {n}
          </button>
        ),
      )}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page === total} aria-label={t("העמוד הבא")} className={cn(arrow, compact && "ms-2 w-8 text-[22px]")}>
        <span aria-hidden="true">{t("←")}</span>
      </button>
    </nav>
  );
}
