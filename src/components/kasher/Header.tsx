import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useLocation } from "react-router-dom";
import { NAV, NAV_DESKTOP, NAV_GROUP } from "./data";
import { SiteLink } from "./SiteLink";
import { LogoMark } from "./LogoMark";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const close = () => setMenu(false);

  return (
    <>
      <a
        href="#main"
        className="fixed right-4 top-[-80px] z-[100] rounded-xl bg-ink px-5 py-3 font-bold text-white focus:top-4 focus:text-white"
      >
        דילוג לתוכן
      </a>

      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 backdrop-blur-[16px] transition-[background,box-shadow] duration-[400ms]",
          scrolled
            ? "bg-white/[.86] shadow-[0_1px_0_rgba(12,23,51,.08),0_10px_30px_-18px_rgba(12,23,51,.25)]"
            : "bg-white/0",
        )}
      >
        <div
          className={cn(
            "mx-auto flex items-center justify-between gap-6 px-[2.5vw] transition-[padding] duration-[400ms]",
            scrolled ? "py-[17px]" : "py-[22px]",
          )}
        >
          <SiteLink to="/" aria-label="כשר כשר, ועד רבני אירופה. לדף הבית" className="flex items-center gap-2 text-ink hover:text-ink cmp:gap-3">
            <LogoMark className="relative top-[1.5px] h-[39px] w-[39px] text-deep" />
            <span className="flex flex-col leading-none">
              <span className="whitespace-nowrap font-display text-[28px]">
                כשר <span className="text-blue">כשר</span>
              </span>
              <span className="mt-px text-xs tracking-[.02em] text-muted">ועד רבני אירופה</span>
            </span>
          </SiteLink>

          <nav aria-label="ניווט ראשי" className="hidden items-center gap-[clamp(16px,2vw,34px)] dsk:flex">
            {NAV_DESKTOP.map((n) => {
              const active = n.href === pathname || pathname.startsWith(n.href + "/");
              return (
                <SiteLink
                  key={n.label}
                  to={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap border-b-[1.5px] py-2.5 text-lg transition-[color,border-color] duration-[250ms] hover:border-blue hover:text-blue",
                    active ? "border-blue text-blue" : "border-transparent text-ink",
                  )}
                >
                  {n.label}
                </SiteLink>
              );
            })}
            <NavGroup pathname={pathname} />
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="#donate"
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-accent px-6 text-[15px] font-normal text-white transition-[background,transform] duration-[250ms] hover:-translate-y-px hover:bg-accent-hover hover:text-white"
            >
              תרומות <span aria-hidden="true">←</span>
            </a>
            <button
              type="button"
              onClick={() => setMenu(true)}
              aria-label="פתיחת תפריט"
              aria-expanded={menu}
              className="flex h-12 w-12 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-full border-[1.5px] border-ink bg-transparent p-0 dsk:hidden"
            >
              <span className="h-0.5 w-[18px] rounded-sm bg-ink" />
              <span className="h-0.5 w-[18px] rounded-sm bg-ink" />
            </button>
          </div>
        </div>
      </header>

      {menu && (
        <div role="dialog" aria-label="תפריט" className="fixed inset-0 z-[90] flex flex-col overflow-y-auto bg-ink p-6 text-paper">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-white cmp:gap-3">
            <LogoMark className="relative top-[1.5px] h-[39px] w-[39px]" />
            <span className="flex flex-col leading-none">
              <span className="whitespace-nowrap font-display text-[28px] text-white">
                כשר <span className="text-sky">כשר</span>
              </span>
              <span className="mt-px text-xs tracking-[.02em] text-mist">ועד רבני אירופה</span>
            </span>
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="סגירת תפריט"
              className="h-12 w-12 cursor-pointer rounded-full border-[1.5px] border-paper bg-transparent text-[22px] text-paper"
            >
              ✕
            </button>
          </div>
          <nav aria-label="ניווט נייד" className="mt-12 flex flex-col gap-1.5">
            {NAV.map((n) => (
              <SiteLink
                key={n.label}
                to={n.href}
                onClick={close}
                className="border-b border-paper/[.12] py-3.5 font-display text-[36px] leading-[1.15] text-paper hover:text-paper"
              >
                {n.label}
              </SiteLink>
            ))}
          </nav>
          <a
            href="#donate"
            onClick={close}
            className="mt-auto flex h-[60px] items-center justify-center rounded-full bg-accent text-lg font-bold text-white hover:text-white"
          >
            לתרומה ←
          </a>
        </div>
      )}
    </>
  );
}

/** "אודות" dropdown: opens on hover and on click, closes on Escape, outside click or leaving it. */
function NavGroup({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = NAV_GROUP.items.some((n) => n.href === pathname || pathname.startsWith(n.href + "/"));

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border-0 border-b-[1.5px] border-solid bg-transparent px-0 py-2.5 text-lg transition-[color,border-color] duration-[250ms] hover:border-blue hover:text-blue",
          active ? "border-blue text-blue" : "border-transparent text-ink",
        )}
      >
        {NAV_GROUP.label}
        <span aria-hidden="true" className={cn("text-xs transition-transform duration-200", open && "rotate-180")}>
          ▾
        </span>
      </button>
      {open && (
        <div className="absolute right-1/2 top-full translate-x-1/2 pt-2">
          <ul className="m-0 flex min-w-[200px] list-none flex-col gap-1 rounded-[20px] bg-white p-2 shadow-[0_18px_40px_-18px_rgba(12,23,51,.35),0_0_0_1px_rgba(12,23,51,.06)]">
            {NAV_GROUP.items.map((n) => {
              const on = n.href === pathname || pathname.startsWith(n.href + "/");
              return (
                <li key={n.label}>
                  <SiteLink
                    to={n.href}
                    aria-current={on ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "block whitespace-nowrap rounded-[14px] px-4 py-3 text-[17px] transition-colors duration-200 hover:bg-paper hover:text-blue",
                      on ? "bg-paper text-blue" : "text-ink",
                    )}
                  >
                    {n.label}
                  </SiteLink>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
