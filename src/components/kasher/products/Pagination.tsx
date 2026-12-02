import { cn } from "@/lib/utils";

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

const btn = "grid h-10 min-w-10 cursor-pointer place-items-center rounded-full border-none px-2.5 font-mono text-sm cmp:h-12 cmp:min-w-12 cmp:px-3 cmp:text-[15px] transition-colors duration-[250ms]";

export function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (p: number) => void }) {
  if (total < 2) return null;
  return (
    <nav aria-label="מעבר בין עמודי המוצרים" className="mt-[clamp(32px,3.6vw,56px)] flex items-center justify-center gap-1 cmp:gap-1.5">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="העמוד הקודם" className={cn(btn, "bg-paper text-ink hover:bg-ink hover:text-white disabled:cursor-default disabled:opacity-35 disabled:hover:bg-paper disabled:hover:text-ink")}>
        <span aria-hidden="true">→</span>
      </button>
      {pages(page, total).map((n, i) =>
        n === "…" ? (
          <span key={`gap${i}`} aria-hidden="true" className="px-1 text-muted">
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`עמוד ${n}`}
            aria-current={n === page ? "page" : undefined}
            className={cn(btn, n === page ? "bg-ink text-white" : "bg-transparent text-ink hover:bg-paper")}
          >
            {n}
          </button>
        ),
      )}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page === total} aria-label="העמוד הבא" className={cn(btn, "bg-paper text-ink hover:bg-ink hover:text-white disabled:cursor-default disabled:opacity-35 disabled:hover:bg-paper disabled:hover:text-ink")}>
        <span aria-hidden="true">←</span>
      </button>
    </nav>
  );
}
