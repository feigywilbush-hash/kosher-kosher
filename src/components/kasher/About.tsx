import { asset } from "./data";
import { SiteLink } from "./SiteLink";
import { t } from "@/i18n";

const LINKS = [
  { t: "רבני כשר כשר", d: "הרבנים והמשגיחים של המערך, לפי אזור ותחום.", href: "/rabbis" },
  { t: "עדכוני כשרות", d: "הענקה, חידוש, השעיה והסרה של כשרות, והודעות לציבור.", href: "/updates" },
  { t: "הצטרפות להשגחה", d: "לבעלי עסקים: תהליך מסודר, ליווי צמוד ותעודה.", href: "/join" },
];

export function About() {
  return (
    <section
      id="about"
      data-screen-label="About"
      className="mx-auto max-w-[1480px] scroll-mt-[90px] px-[clamp(20px,4.6vw,80px)] pb-[clamp(80px,9vw,140px)] pt-10 cmp:pt-[clamp(96px,12vw,180px)]"
    >
      <div className="mt-0 cmp:mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,460px),1fr))] min-[1083px]:grid-cols-[minmax(0,496px)_minmax(0,1fr)] items-end gap-[clamp(32px,6vw,100px)]">
        <div id="about-statement" data-reveal="0" className="flex w-full max-w-[640px] flex-col gap-[clamp(18px,2vw,28px)] self-center [container-type:inline-size]">
          <h2 className="m-0 font-display text-[clamp(48px,5.6vw,98px)] font-normal leading-[.92] text-ink">{t("הרב ידידיה כהן שליט\"א")}</h2>
          <div className="mt-[calc(-1*clamp(12px,1.6vw,22px))] font-display text-[clamp(48px,5.6vw,98px)] leading-none text-blue">
            <span className="block whitespace-nowrap">{t("הרב הראשי של קפריסין ויוון")}</span>
            <span className="block whitespace-nowrap">{t("נשיא ועד רבני אירופה")}</span>
          </div>
          <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.75] text-ink [text-wrap:pretty]">
            {t("הרב ידידיה כהן עומד בראש מערך הכשרות בקפריסין ויוון ומשמש כנשיא ועד רבני אירופה שע״י תפארת ישראל. אחראי על הפיקוח השוטף על העסקים, הדרכת המשגיחים ומתן מענה כשרותי לציבור המטייל והתושב בארץ ובעולם.")}
          </p>
          <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.75] text-muted [text-wrap:pretty]">
            {t("אתר כשרכשר פועל בהכוונת רבני ועד רבני אירופה שע״י תפארת ישראל, מתוך מטרה לתת לציבור מענה כשרותי מקצועי, ברור ואחראי בארץ ובעולם -")} <strong className="text-ink">{t("להרבות כשרות בעולם.")}</strong>
          </p>
        </div>
        <div data-reveal="100" className="relative order-[-1] aspect-[4/5] max-h-[620px] w-[calc(100%+40px-5vw)] -mx-[calc(20px-2.5vw)] max-w-none justify-self-end cmp:mx-0 cmp:justify-self-start cmp:w-[min(100%,496px)] rounded-[28px] bg-tint">
          <div
            role="img"
            aria-label={t("הרב ידידיה כהן בודק מוצרים במטבח")}
            className="absolute inset-0 rounded-[28px] bg-cover"
            style={{ backgroundImage: `url(${asset("images/rabbi-inspecting.jpg")})`, backgroundPosition: "50% 30%" }}
          />
        </div>
      </div>

      <div className="mt-[clamp(96px,11vw,170px)] border-b border-ink/[.16]">
        {LINKS.map((l) => (
          <SiteLink
            key={l.t}
            to={l.href}
            data-reveal="0"
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[clamp(16px,2.4vw,40px)] rounded-[20px] border-t border-ink/[.16] px-[clamp(8px,1.2vw,20px)] py-[clamp(22px,2.4vw,34px)] text-ink transition-[background,color] duration-[350ms] hover:bg-blue hover:text-white"
          >
            <span className="flex min-w-0 flex-wrap items-center justify-between gap-x-10 gap-y-2">
              <span className="whitespace-nowrap font-display text-[clamp(32px,3.4vw,56px)] leading-none">{t(l.t)}</span>
              <span className="max-w-[440px] text-[17px] leading-[1.5] opacity-80 [text-wrap:pretty]">{t(l.d)}</span>
            </span>
            <span aria-hidden="true" className="grid h-[52px] w-[52px] place-items-center rounded-full border-[1.5px] border-current text-xl">
              {t("←")}
            </span>
          </SiteLink>
        ))}
      </div>
    </section>
  );
}
