import { useCallback, useEffect, useRef, useState } from "react";
import { useModal } from "@/hooks/use-modal";
import { cn } from "@/lib/utils";
import { useLocation } from "react-router-dom";
import { NAV } from "./data";
import { SiteLink } from "./SiteLink";
import { LogoMark } from "./LogoMark";
import { LangSwitch, LangLinks } from "./LangSwitch";
import { t } from "@/i18n";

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

  const close = useCallback(() => setMenu(false), []);
  const menuRef = useRef<HTMLDivElement>(null);
  useModal(menuRef, close, menu);

  return (
    <>
      <a
        href="#main"
        className="fixed start-4 top-[-80px] z-[100] rounded-xl bg-ink px-5 py-3 font-bold text-white focus:top-4 focus:text-white"
      >
        {t("דילוג לתוכן")}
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
          <SiteLink to="/" className="flex items-center gap-2 text-ink hover:text-ink cmp:gap-3">
            <LogoMark className="relative top-[1.5px] h-[39px] w-[39px] text-deep" />
            <span className="flex flex-col leading-none">
              <span className="whitespace-nowrap font-display text-[28px]">
                {t("כשר")} <span className="text-blue">{t("כשר")}</span>
              </span>
              <span className="mt-px text-xs tracking-[.02em] text-muted">{t("ועד רבני אירופה")}</span>
            </span>
            <span className="sr-only">{t("לדף הבית")}</span>
          </SiteLink>

          <nav aria-label={t("ניווט ראשי")} className="hidden items-center gap-[clamp(16px,2vw,34px)] dsk:flex">
            {NAV.map((n) => {
              const active = n.href === pathname || pathname.startsWith(n.href + "/");
              return (
                <SiteLink
                  key={n.label}
                  to={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "border-b-[1.5px] py-2.5 text-lg transition-[color,border-color] duration-[250ms] hover:border-blue hover:text-blue",
                    active ? "border-blue text-blue" : "border-transparent text-ink",
                  )}
                >
                  {t(n.label)}
                </SiteLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden dsk:block">
              <LangSwitch />
            </div>
            <a
              href="#donate"
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-accent px-6 text-[15px] font-normal text-white transition-[background,transform] duration-[250ms] hover:-translate-y-px hover:bg-accent-hover hover:text-white"
            >
              {t("תרומות")} <span aria-hidden="true">{t("←")}</span>
            </a>
            <button
              type="button"
              onClick={() => setMenu(true)}
              aria-label={t("פתיחת תפריט")}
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
        <div ref={menuRef} role="dialog" aria-modal="true" aria-label={t("תפריט")} tabIndex={-1} data-lenis-prevent className="fixed inset-0 z-[90] flex flex-col overflow-y-auto overscroll-contain bg-ink p-5 text-paper outline-none">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-white cmp:gap-3">
            <LogoMark className="relative top-[1.5px] h-[39px] w-[39px]" />
            <span className="flex flex-col leading-none">
              <span className="whitespace-nowrap font-display text-[28px] text-white">
                {t("כשר")} <span className="text-sky">{t("כשר")}</span>
              </span>
              <span className="mt-px text-xs tracking-[.02em] text-mist">{t("ועד רבני אירופה")}</span>
            </span>
            </span>
            <button
              type="button"
              onClick={close}
              aria-label={t("סגירת תפריט")}
              className="h-12 w-12 cursor-pointer rounded-full border-[1.5px] border-paper bg-transparent text-[22px] text-paper"
            >
              ✕
            </button>
          </div>
          <nav aria-label={t("ניווט נייד")} className="mt-6 flex flex-col">
            {NAV.map((n) => (
              <SiteLink
                key={n.label}
                to={n.href}
                onClick={close}
                className="border-b border-paper/[.12] py-2.5 font-body text-[20px] font-bold leading-[1.25] text-paper hover:text-paper"
              >
                {t(n.label)}
              </SiteLink>
            ))}
          </nav>
          <LangLinks
            className="mb-5 mt-5 gap-1.5"
            itemClassName={(on) =>
              cn(
                "inline-flex h-10 items-center rounded-full border-[1.5px] px-3 text-sm",
                on ? "border-paper bg-paper text-ink hover:text-ink" : "border-paper/30 text-paper hover:border-paper hover:text-paper",
              )
            }
          />
          <a
            href="#donate"
            onClick={close}
            className="sticky bottom-0 mt-auto flex h-[56px] shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-white hover:text-white"
          >
            {t("לתרומה ←")}
          </a>
        </div>
      )}
    </>
  );
}
