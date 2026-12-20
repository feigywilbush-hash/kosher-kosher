import { useState } from "react";
import { Consent } from "./Consent";
import { sendRequest, SEND_ERROR } from "@/lib/send-request";
import { Accent, Lines } from "./PageText";
import { pageText } from "@/data/pages";
import { cn } from "@/lib/utils";
import { NAV, asset } from "./data";
import { SiteLink } from "./SiteLink";
import { LangLinks } from "./LangSwitch";
import { t, tf } from "@/i18n";

/** Suggested amounts for supporting the council's public work. A donation, not a fee for a service. */
const AMOUNTS = [
  { v: 18, goal: "תמיכה בפעילות" },
  { v: 180, goal: "שותפות בפעילות" },
  { v: 360, goal: "שותפות מורחבת" },
];
const FREE = 0;
const FREQS = [
  { id: "once", label: "חד־פעמי" },
  { id: "monthly", label: "הוראת קבע" },
] as const;
const CONTACTS = [
  { k: "טלפון", f: "phone" },
  { k: "וואטסאפ", f: "whatsapp" },
  { k: "דוא״ל", f: "email" },
  { k: "כתובת", f: "address" },
  { k: "שעות פעילות", f: "hours" },
];
const TOPICS = ["בירור כשרות של מוצר", "מסעדה או עסק", "הצטרפות להשגחה", "אחר"];
const DOTS = `url(${asset("images/world-dots.svg")})`;

const field = "w-full h-[52px] border-0 border-b-[1.5px] border-paper/60 bg-transparent p-0 text-lg text-paper outline-none focus:border-paper";
const fieldLabel = "block text-[13px] font-bold text-sky";

export function Footer() {
  const [amount, setAmount] = useState(180);
  const [custom, setCustom] = useState("");
  const isFree = amount === FREE;
  const customNum = Number(custom);
  const shown = isFree ? (custom && customNum > 0 ? customNum : null) : amount;
  const [freq, setFreq] = useState<(typeof FREQS)[number]["id"]>("once");
  const [sent, setSent] = useState(false);
  const [sendErr, setSendErr] = useState("");

  return (
    <footer
      id="contact"
      data-screen-label="Footer"
      className="relative scroll-mt-[90px] overflow-hidden pt-6 text-paper cmp:pt-[2.5vw]"
      style={{ background: "linear-gradient(180deg, var(--footer-top, #EEF2FB) 0, var(--footer-top, #EEF2FB) clamp(140px,16vw,260px), #0C1733 clamp(140px,16vw,260px))" }}
    >
      {/* Donate */}
      <div
        id="donate"
        className="relative mx-[2.5vw] grid scroll-mt-[90px] grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-center gap-[clamp(36px,5vw,80px)] overflow-hidden rounded-[32px] bg-accent px-[clamp(20px,4.6vw,80px)] py-[clamp(36px,5.4vw,88px)] text-white shadow-[0_50px_90px_-40px_rgba(12,23,51,.55)]"
      >
        <div aria-hidden="true" className="pointer-events-none absolute aspect-square rounded-full border-2 border-white/[.18]" style={{ left: "-12%", top: "-40%", width: "min(70vw,760px)" }} />
        <div aria-hidden="true" className="pointer-events-none absolute aspect-square rounded-full border border-dashed border-white/[.22]" style={{ left: "-6%", top: "-28%", width: "min(56vw,600px)" }} />
        <div data-reveal="0" className="relative">
          <h2 className="mb-0 mt-[18px] font-display text-[clamp(48px,6.4vw,112px)] font-normal leading-[.94] [text-wrap:balance]"><Accent text={pageText("footer", "donateTitle")} /></h2>
          <p className="mb-0 mt-[22px] max-w-[500px] text-lg font-normal leading-[1.6]"><Lines text={pageText("footer", "donateText")} /></p>
        </div>
        <div data-reveal="150" className="relative rounded-[26px] bg-white p-[clamp(24px,2.6vw,36px)] text-ink">
          <div role="group" aria-label={t("תדירות")} className="grid grid-cols-2 gap-1 rounded-full bg-paper p-1">
            {FREQS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFreq(f.id)}
                aria-pressed={freq === f.id}
                className={cn("h-11 cursor-pointer rounded-full border-none text-[15px] font-normal", freq === f.id ? "bg-ink text-white" : "bg-transparent text-ink")}
              >
                {t(f.label)}
              </button>
            ))}
          </div>
          <div className="mb-2.5 mt-[22px] text-sm font-normal">{t("סכומים מוצעים לתמיכה")}</div>
          <div role="group" aria-label={t("סכום")} className="grid grid-cols-2 gap-2 cmp:grid-cols-4">
            {AMOUNTS.map((a) => {
              const on = amount === a.v;
              return (
                <button
                  key={a.v}
                  type="button"
                  onClick={() => setAmount(a.v)}
                  aria-pressed={on}
                  className={cn(
                    "flex min-h-[76px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-[1.5px] px-1.5 py-2.5 font-body transition-all duration-200",
                    on ? "border-ink bg-ink text-white" : "border-ink/[.16] bg-white text-ink",
                  )}
                >
                  <span className="text-[22px] font-bold leading-none">₪{t(a.v)}</span>
                  <span className={cn("text-center text-xs font-normal leading-[1.25]", on ? "text-soft" : "text-muted")}>{t(a.goal)}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setAmount(FREE)}
              aria-pressed={isFree}
              className={cn(
                "flex min-h-[76px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-[1.5px] px-1.5 py-2.5 font-body transition-all duration-200",
                isFree ? "border-ink bg-ink text-white" : "border-ink/[.16] bg-white text-ink",
              )}
            >
              <span className="text-[22px] font-bold leading-none">₪ ?</span>
              <span className={cn("text-center text-xs font-normal leading-[1.25]", isFree ? "text-soft" : "text-muted")}>{t("סכום חופשי")}</span>
            </button>
          </div>
          <p className="mb-0 mt-2.5 text-[13px] leading-[1.5] text-muted">{t("הסכומים הם הצעה בלבד. התרומה תומכת בפעילות הציבורית של הוועד, ואינה תשלום עבור שירות.")}</p>
          {isFree && (
            <div className="mt-2 flex h-14 items-center gap-2 rounded-2xl border-[1.5px] border-ink/[.16] px-4 focus-within:border-ink">
              <span className="text-lg font-bold">₪</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                autoFocus
                aria-label={t("סכום חופשי")}
                placeholder={t("הסכום שלכם")}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                className="h-full w-full border-0 bg-transparent text-lg text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
          )}
          <a
            href="#donate"
            className="mt-[18px] flex h-16 items-center justify-center gap-2.5 rounded-full bg-accent text-lg font-normal text-white hover:bg-accent-hover hover:text-white"
          >
            {shown ? tf("לתרומה של ₪{a}{b}", { a: t(shown), b: t(freq === "monthly" ? " בחודש" : "") }) : t("לתרומה")} <span aria-hidden="true">{t("←")}</span>
          </a>
          <div className="mt-3 text-center text-[13px] text-muted">{t("תרומה מאובטחת · קבלה נשלחת במייל")}</div>
        </div>
      </div>

      {/* Contact */}
      <div className="relative isolate">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 grid place-items-center overflow-hidden"
          style={{
            WebkitMaskImage: "radial-gradient(ellipse 70% 75% at 50% 50%, #000 35%, transparent 100%)",
            maskImage: "radial-gradient(ellipse 70% 75% at 50% 50%, #000 35%, transparent 100%)",
          }}
        >
          <div className="relative flex-none" style={{ width: "max(150%, 1600px)", aspectRatio: "1800 / 690" }}>
            <div className="absolute inset-0 bg-sky opacity-[.035]" style={{ WebkitMaskImage: DOTS, maskImage: DOTS, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }} />
          </div>
        </div>
        <div className="mx-auto flex max-w-[1480px] flex-wrap gap-[clamp(48px,6vw,104px)] px-[clamp(20px,4.6vw,80px)] pt-[clamp(64px,8vw,120px)]">
          <div className="min-w-0 flex-[1_1_480px]">
            <h2 className="m-0 font-display text-[clamp(44px,5vw,84px)] font-normal leading-[.95]">
              <Accent text={pageText("footer", "contactTitle")} className="text-sky" />
            </h2>
            <p className="mb-0 mt-4 text-lg leading-[1.6] text-mist"><Lines text={pageText("footer", "contactText")} /></p>
            {!sent ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSendErr("");
                  try {
                    await sendRequest("message", e.currentTarget, "name");
                    setSent(true);
                  } catch {
                    setSendErr(t(SEND_ERROR));
                  }
                }}
                className="mt-9 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-x-7 gap-y-6"
              >
                <div>
                  <label htmlFor="c-name" className={fieldLabel}>{t("שם מלא")}</label>
                  <input id="c-name" name="name" required autoComplete="name" className={field} />
                </div>
                <div>
                  <label htmlFor="c-phone" className={fieldLabel}>{t("טלפון")}</label>
                  <input id="c-phone" name="phone" type="tel" required autoComplete="tel" className={cn(field, "text-right [direction:ltr]")} />
                </div>
                <div className="col-span-full">
                  <label htmlFor="c-topic" className={fieldLabel}>{t("נושא הפנייה")}</label>
                  <select id="c-topic" name="topic" className={field}>
                    {TOPICS.map((x) => (
<option key={x} value={x} className="text-ink">{t(x)}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-full">
                  <label htmlFor="c-msg" className={fieldLabel}>{t("הודעה")}</label>
                  <textarea id="c-msg" name="message" required rows={3} className={cn(field, "h-auto resize-y py-3.5")} />
                </div>
                {sendErr && (
                  <p role="alert" className="col-span-full m-0 text-[15px] font-bold text-[#FFB4A6]">
                    {t(sendErr)}
                  </p>
                )}
                <Consent dark />
                <div className="col-span-full">
                  <button type="submit" className="inline-flex h-[60px] cursor-pointer items-center gap-2.5 rounded-full border-none bg-accent px-[34px] text-[17px] font-normal text-white hover:bg-accent-hover">
                    {t("שליחה")} <span aria-hidden="true">{t("←")}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div role="status" className="mt-9 flex items-center gap-5 rounded-3xl border-[1.5px] border-paper/25 p-7">
                <span aria-hidden="true" className="grid h-16 w-16 flex-none -rotate-12 place-items-center rounded-full border-[3px] border-accent font-display text-[22px] text-accent">
                  {t("התקבל")}
                </span>
                <span className="text-lg leading-[1.5]">{t("תודה, הפנייה התקבלה. נציג יחזור אליכם בהקדם.")}</span>
              </div>
            )}
          </div>
          <div className="grid min-w-0 flex-[1_1_340px] grid-cols-1 content-end gap-10 sm:grid-cols-[repeat(3,max-content)] sm:justify-between pb-[84px]">
            <div>
              <div className="mb-[18px] font-display text-[36px] sm:text-[clamp(26px,2.2vw,34px)] leading-none text-sky">{t("פרטי התקשרות")}</div>
              {CONTACTS.map((c) => (
                <div key={c.k} className="border-b border-paper/10 py-2.5">
                  <div className="text-xs text-mist">{t(c.k)}</div>
                  <div className="mt-1 text-[17px]">{pageText("footer", c.f)}</div>
                </div>
              ))}
            </div>
            <div>
              <div className="mb-[18px] font-display text-[36px] sm:text-[clamp(26px,2.2vw,34px)] leading-none text-sky">{t("באתר")}</div>
              <nav aria-label={t("ניווט תחתון")} className="flex flex-col gap-1">
                {[...NAV, { label: "תרומות", href: "#donate" }].map((n) => (
                  <SiteLink key={n.label} to={n.href} className="py-2 text-[17px] text-paper hover:text-sky">
                    {t(n.label)}
                  </SiteLink>
                ))}
              </nav>
            </div>
            <div>
              <div aria-hidden="true" className="invisible mb-[18px] hidden font-display text-[36px] sm:text-[clamp(26px,2.2vw,34px)] leading-none md:block">&nbsp;</div>
              <nav aria-label={t("מידע משפטי")} className="flex flex-col gap-1">
                {[
                  { l: "הצהרת נגישות", to: "/accessibility" },
                  { l: "מדיניות פרטיות", to: "/privacy" },
                  { l: "תקנון", to: "/terms" },
                ].map(({ l, to }) => (
                  <SiteLink key={l} to={to} className="py-2 text-[17px] text-paper hover:text-sky">
                    {t(l)}
                  </SiteLink>
                ))}
              </nav>
              <LangLinks
                className="mt-4 gap-x-4 gap-y-1"
                itemClassName={(on) => cn("py-2 text-[17px]", on ? "text-sky hover:text-sky" : "text-paper hover:text-sky")}
              />
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="h-[clamp(110px,9vw,150px)]" />
      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1480px] flex-wrap justify-between gap-x-6 gap-y-3 px-[clamp(20px,4.6vw,80px)] pb-12 pt-[22px] text-[17px] text-mist">
        <span>{t("© 2026 כשר כשר · ועד רבני אירופה")}</span>
        <span>
          {t("אפיון עיצוב ופיתוח:")}{" "}
          <a href="https://faigywilbush.com/" target="_blank" rel="noopener" className="text-mist underline-offset-4 hover:text-sky hover:underline">
            {t("פייגי וילבושביץ")}
          </a>
        </span>
      </div>
    </footer>
  );
}
