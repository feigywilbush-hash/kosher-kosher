import { useCallback, useEffect, useRef, useState } from "react";
import { useModal } from "@/hooks/use-modal";
import { t } from "@/i18n";
import { SiteLink } from "./SiteLink";
import { cn } from "@/lib/utils";
import { applyA11y, loadA11y, A11Y_NONE as NONE, A11Y_ZOOMS as ZOOMS, A11Y_KEY as KEY, type A11yPrefs as Prefs } from "@/lib/a11y";

/**
 * Accessibility button and panel (in the spirit of the Ally plugin): text size, contrast, grayscale,
 * link highlighting, readable font and stopping animations (the choices themselves: src/lib/a11y.ts).
 */

const Icon = ({ d, className }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("h-6 w-6", className)} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const I = {
  bigger: "M4 18 9 6l5 12M5.6 14h6.8M17 9v6M14 12h6",
  smaller: "M4 18 9 6l5 12M5.6 14h6.8M14 12h6",
  contrast: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0v18",
  invert: "M12 3a9 9 0 1 0 0 18V3ZM12 7a5 5 0 0 1 0 10",
  gray: "M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z",
  links: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  font: "M5 19 10 5h1l5 14M7 14h7M18 19v-6",
  still: "M9 5v14M15 5v14",
  reset: "M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4",
};

export function A11yWidget() {
  const [open, setOpen] = useState(false);
  const [p, setP] = useState<Prefs>(NONE);
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useModal(panel, close, open);

  useEffect(() => setP(loadA11y()), []);

  const update = (next: Prefs) => {
    setP(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode: the choice still applies to this page */
    }
    applyA11y(next);
  };
  const toggle = (k: Exclude<keyof Prefs, "zoom">) => {
    const next = { ...p, [k]: !p[k] };
    // Contrast and inverted colours are alternatives, like in Ally.
    if (k === "contrast" && next.contrast) next.invert = false;
    if (k === "invert" && next.invert) next.contrast = false;
    update(next);
  };
  const used = JSON.stringify(p) !== JSON.stringify(NONE);

  const tile = (on: boolean) =>
    cn(
      "flex min-h-[84px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-[1.5px] px-2 py-3 text-center text-[14px] font-bold leading-tight transition-colors",
      on ? "border-blue bg-blue text-white" : "border-ink/10 bg-white text-ink hover:border-blue",
    );

  const toggles: { k: Exclude<keyof Prefs, "zoom">; label: string; icon: string }[] = [
    { k: "contrast", label: t("ניגודיות גבוהה"), icon: I.contrast },
    { k: "invert", label: t("ניגודיות הפוכה"), icon: I.invert },
    { k: "gray", label: t("גווני אפור"), icon: I.gray },
    { k: "links", label: t("הדגשת קישורים"), icon: I.links },
    { k: "font", label: t("גופן קריא"), icon: I.font },
    { k: "still", label: t("עצירת אנימציות"), icon: I.still },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("תפריט נגישות")}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="kk-a11y-btn fixed bottom-4 left-4 z-[80] grid h-14 w-14 cursor-pointer place-items-center rounded-full border-2 border-white bg-blue text-white shadow-[0_6px_20px_rgba(12,23,51,.35)] transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {/* The international accessibility symbol: a person with open arms. */}
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-8 w-8" fill="currentColor">
          <circle cx="12" cy="4.2" r="2.1" />
          <path d="M4.2 7.6a1 1 0 0 1 1.2-.7c2.2.6 4.4.9 6.6.9s4.4-.3 6.6-.9a1 1 0 1 1 .5 1.9c-1.7.5-3.4.8-5.1.9v3.6l2 7.2a1.1 1.1 0 0 1-2.1.6L12 15.2l-1.9 5.9a1.1 1.1 0 0 1-2.1-.6l2-7.2V9.7c-1.7-.1-3.4-.4-5.1-.9a1 1 0 0 1-.7-1.2Z" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-[95]" data-lenis-prevent>
          <div className="absolute inset-0 bg-ink/40" onClick={close} aria-hidden="true" />
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="kk-a11y-title"
            tabIndex={-1}
            className="absolute bottom-0 left-0 flex max-h-[100dvh] w-full flex-col overflow-y-auto overscroll-contain bg-paper text-ink shadow-2xl outline-none sm:bottom-4 sm:left-4 sm:max-h-[calc(100dvh-32px)] sm:w-[380px] sm:rounded-3xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between bg-blue px-5 py-4 text-white">
              <h2 id="kk-a11y-title" className="m-0 font-body text-[20px] font-bold text-white">
                {t("תפריט נגישות")}
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label={t("סגירת תפריט הנגישות")}
                className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border-[1.5px] border-white/70 bg-transparent text-[18px] text-white hover:border-white"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-4 p-5">
              <div className="rounded-2xl border-[1.5px] border-ink/10 bg-white p-3">
                <p className="m-0 mb-2 text-center text-[14px] font-bold">
                  {t("גודל טקסט")} · <span dir="ltr">{Math.round(ZOOMS[p.zoom] * 100)}%</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={p.zoom === 0}
                    onClick={() => update({ ...p, zoom: p.zoom - 1 })}
                    className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-ink/10 bg-paper text-[14px] font-bold text-ink hover:border-blue disabled:cursor-default disabled:opacity-40"
                  >
                    <Icon d={I.smaller} className="h-5 w-5" />
                    {t("הקטנת טקסט")}
                  </button>
                  <button
                    type="button"
                    disabled={p.zoom === ZOOMS.length - 1}
                    onClick={() => update({ ...p, zoom: p.zoom + 1 })}
                    className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-ink/10 bg-paper text-[14px] font-bold text-ink hover:border-blue disabled:cursor-default disabled:opacity-40"
                  >
                    <Icon d={I.bigger} className="h-5 w-5" />
                    {t("הגדלת טקסט")}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {toggles.map(({ k, label, icon }) => (
                  <button key={k} type="button" aria-pressed={p[k]} onClick={() => toggle(k)} className={tile(p[k])}>
                    <Icon d={icon} />
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => update(NONE)}
                disabled={!used}
                className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-bold text-white hover:bg-navy disabled:cursor-default disabled:opacity-40"
              >
                <Icon d={I.reset} className="h-5 w-5" />
                {t("איפוס הגדרות")}
              </button>

              <SiteLink to="/accessibility" onClick={close} className="text-center text-[15px] font-bold text-blue underline underline-offset-4">
                {t("הצהרת נגישות")}
              </SiteLink>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
