import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { LANGS, lang, pathInLang, t } from "@/i18n";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Links to the same page in each language (a full page load, so only that language's texts download). */
function useLangLinks() {
  const { pathname, search, hash } = useLocation();
  return LANGS.map((l) => ({ ...l, href: BASE + pathInLang(pathname, l.code) + search + hash, on: l.code === lang }));
}

/** Header button: the current language, opening a short list of the others. */
export function LangSwitch({ dark = false }: { dark?: boolean }) {
  const links = useLangLinks();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", off);
    document.addEventListener("keydown", off);
    return () => {
      document.removeEventListener("mousedown", off);
      document.removeEventListener("keydown", off);
    };
  }, [open]);

  const cur = links.find((l) => l.on)!;
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          "inline-flex h-12 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] bg-transparent px-3.5 text-[15px] transition-colors duration-[250ms]",
          dark ? "border-paper/40 text-paper hover:border-paper" : "border-ink/20 text-ink hover:border-ink",
        )}
      >
        <Globe size={17} strokeWidth={1.8} aria-hidden="true" />
        <span className="font-bold tracking-[.04em]">{cur.short}</span>
        <span className="sr-only">{` · ${t("שפה")}: ${cur.label}`}</span>
      </button>
      {open && (
        <ul className="absolute end-0 top-[calc(100%+8px)] z-[60] m-0 min-w-[168px] list-none overflow-hidden rounded-[18px] bg-white p-1.5 shadow-[0_24px_50px_-18px_rgba(12,23,51,.35),0_0_0_1px_rgba(12,23,51,.06)]">
          {links.map((l) => (
            <li key={l.code}>
              <a
                href={l.href}
                lang={l.code}
                dir={l.dir}
                hrefLang={l.code}
                aria-current={l.on ? "true" : undefined}
                className={cn(
                  "flex items-center justify-between gap-4 rounded-xl px-3.5 py-2.5 text-start text-[15px] transition-colors",
                  l.on ? "bg-tint font-bold text-blue" : "text-ink hover:bg-paper hover:text-blue",
                )}
              >
                {l.label}
                <span className="text-xs tracking-[.04em] text-muted">{l.short}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A plain row of the four languages (mobile menu, footer). */
export function LangLinks({ className, itemClassName }: { className?: string; itemClassName?: (on: boolean) => string }) {
  const links = useLangLinks();
  return (
    <nav aria-label={t("שפה")} className={cn("flex flex-wrap items-center gap-2", className)}>
      {links.map((l) => (
        <a
          key={l.code}
          href={l.href}
          lang={l.code}
          hrefLang={l.code}
          aria-current={l.on ? "true" : undefined}
          className={itemClassName ? itemClassName(l.on) : undefined}
        >
          {l.label}
        </a>
      ))}
    </nav>
  );
}
