import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import { DESTINATIONS } from "@/data/destinations";
import { ALL_RABBIS, PRESIDENT, RABBI_CONTACT, rabbiPath, type Certification, type Rabbi, type RabbiGroup } from "@/data/rabbis";
import { countryPath } from "../world/paths";
import { SiteLink } from "../SiteLink";
import { RabbiPhoto } from "./RabbiPhoto";
import { CertMedia } from "./CertMedia";
import { t } from "@/i18n";

const GROUP_LABEL: Record<RabbiGroup, string> = { rabbis: "רבני הארגון", supervision: "השגחה ופיקוח" };

function Pending({ children }: { children: string }) {
  return <p className="m-0 text-[17px] leading-[1.6] text-muted">{children}</p>;
}

function Fact({ n, title, children, delay, wide }: { n: string; title: string; children: ReactNode; delay: number; wide?: boolean }) {
  return (
    <section data-reveal={String(delay)} aria-labelledby={`fact-${n}`} className={`flex flex-col gap-4 rounded-[28px] bg-paper p-[clamp(22px,2.4vw,36px)] ${wide ? "cmp:col-span-2" : ""}`}>
      <div className="flex items-baseline justify-between gap-4 border-b border-ink/[.12] pb-4">
        <h2 id={`fact-${n}`} className="m-0 font-display text-[clamp(28px,2.4vw,38px)] font-normal leading-none">
          {t(title)}
        </h2>
        <span aria-hidden="true" className="font-mono text-xs text-blue">
          {n}
        </span>
      </div>
      {children}
    </section>
  );
}

function Tags({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
      {items.map(({ label, to }) => {
        const body = (
          <>
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue" />
            {t(label)}
            {to && <span aria-hidden="true">{t("←")}</span>}
          </>
        );
        const cls = "inline-flex items-center gap-2 rounded-full border border-ink/[.14] bg-white px-4 py-2 text-[16px] text-ink";
        return (
          <li key={label}>
            {to ? (
              <Link to={to} className={`${cls} transition-colors hover:border-blue hover:text-blue`}>
                {t(body)}
              </Link>
            ) : (
              <span className={cls}>{t(body)}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {items.map((x) => (
        <li key={x} className="flex items-start gap-3 text-[17px] leading-[1.55] text-ink">
          <span aria-hidden="true" className="mt-[.55em] h-1.5 w-1.5 flex-none rounded-full bg-blue" />
          {t(x)}
        </li>
      ))}
    </ul>
  );
}

export function RabbiDetail({ r }: { r: Rabbi }) {
  useKasherMotion();
  const isPresident = r.id === PRESIDENT.id;
  const roleLines = isPresident ? ["הרב הראשי של קפריסין ויוון", "נשיא ועד רבני אירופה"] : [r.title];

  // Countries link to their kashrut page when the site has one; otherwise fall back to the broad regions.
  const countries = (r.countries ?? []).map((c) => {
    const d = DESTINATIONS.find((x) => x.name === c);
    return { label: c, to: d && countryPath(d) };
  });
  const places = countries.length ? countries : (r.regions ?? []).map((g) => ({ label: g }));

  // Text-only certifications are listed; ones with a picture or video go in the gallery.
  const certs = r.certifications ?? [];
  const certMedia = certs.filter((c): c is Exclude<Certification, string> => typeof c !== "string" && !!(c.image || c.video || c.pdf));
  const certText = certs.filter((c) => !certMedia.includes(c as never)).map((c) => (typeof c === "string" ? c : c.title));

  const others = ALL_RABBIS.filter((x) => x.id !== r.id && x.group === r.group).slice(0, 3);

  return (
    <section data-screen-label="Rabbi" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,7vw,112px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
        <nav aria-label={t("פירורי לחם")} data-hero-in="0" className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            {t("דף הבית")}
          </SiteLink>
          <span aria-hidden="true">/</span>
          <SiteLink to="/rabbis" className="text-muted hover:text-blue">
            {t("רבני כשר כשר")}
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            {t(r.name)}
          </span>
        </nav>

        {/* Header */}
        <div className="mt-[clamp(28px,4vw,64px)] grid grid-cols-1 items-center gap-[clamp(24px,3.4vw,56px)] cmp:grid-cols-[auto_minmax(0,1fr)]">
          <div data-hero-in="0">
            <RabbiPhoto rabbi={r} size="xl" />
          </div>
          <div>
            <span data-hero-in="0" className="inline-block rounded-full bg-tint px-3.5 py-1.5 text-sm text-blue">
              {t(GROUP_LABEL[r.group])}
            </span>
            <h1 className="m-0 mt-4 font-display text-[clamp(48px,6vw,104px)] font-normal leading-[.9]">
              <span className="block overflow-hidden pb-[.06em]">
                <span data-line className="block">
                  {t(r.name)}
                </span>
              </span>
            </h1>
            <p data-hero-in="100" className="mb-0 mt-3 font-display text-[clamp(26px,2.4vw,40px)] leading-[1.05] text-blue">
              {roleLines.map((l) => (
                <span key={l} className="block">
                  {t(l)}
                </span>
              ))}
            </p>
            {r.bio && (
              <p data-hero-in="200" className="mb-0 mt-5 max-w-[680px] text-[clamp(17px,1.3vw,19px)] leading-[1.7] text-muted [text-wrap:pretty]">
                {t(r.bio)}
              </p>
            )}
          </div>
        </div>

        {/* Facts */}
        <div className="mt-[clamp(56px,6vw,96px)] grid grid-cols-1 gap-4 cmp:grid-cols-2">
          <Fact n="01" title={t("תפקיד")} delay={0}>
            <List items={roleLines} />
          </Fact>
          <Fact n="02" title={t("תחומי אחריות")} delay={90}>
            {r.responsibilities?.length ? <List items={r.responsibilities} /> : <Pending>{t("הפרטים יעודכנו בקרוב.")}</Pending>}
          </Fact>
          <Fact n="03" title={t("מדינות פעילות")} delay={0} wide={certMedia.length > 0}>
            {places.length ? <Tags items={places} /> : <Pending>{t("הפרטים יעודכנו בקרוב.")}</Pending>}
          </Fact>
          <Fact n="04" title={t("הסמכות")} delay={90} wide={certMedia.length > 0}>
            {certText.length > 0 && <List items={certText} />}
            {certMedia.length > 0 && <CertMedia items={certMedia} />}
            {!certText.length && !certMedia.length && <Pending>{t("ההסמכות יפורסמו כאן לאחר אישור הוועד.")}</Pending>}
            <p className="m-0 mt-auto text-sm text-muted">{t("מוצגות רק הסמכות שאושרו לפרסום.")}</p>
          </Fact>
        </div>

        {/* Contact */}
        <div data-reveal="0" className="-mx-[calc(20px-2.5vw)] mt-4 rounded-[28px] bg-ink p-[clamp(20px,2.6vw,40px)] text-white cmp:mx-0">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <div className="max-w-[600px]">
              <h2 className="m-0 font-display text-[clamp(32px,2.8vw,44px)] font-normal leading-none">{t("פנייה לרבני הוועד")}</h2>
              <p className="mb-0 mt-3 text-[17px] leading-[1.65] text-mist [text-wrap:pretty]">
                {t("שאלה בכשרות, בקשה להשגחה או תיאום עם הרב. כותבים לנו ונחזור אליכם.")}
              </p>
            </div>
          </div>
          <dl className="mb-0 mt-6 grid grid-cols-1 gap-x-8 gap-y-4 border-t border-white/[.16] pt-6 cmp:grid-cols-2 dsk:grid-cols-4">
            {RABBI_CONTACT.map((c) => (
              <div key={c.k} className="flex flex-col gap-1">
                <dt className="text-sm text-mist">{t(c.k)}</dt>
                <dd className="m-0 text-lg font-bold">
                  {"href" in c ? (
                    <a
                      href={c.href}
                      dir={c.ltr ? "ltr" : undefined}
                      {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="break-all text-white hover:text-sky"
                    >
                      {t(c.v)}
                    </a>
                  ) : (
                    <span dir={c.ltr ? "ltr" : undefined}>{t(c.v)}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* More from the team */}
        {others.length > 0 && (
          <div className="mt-[clamp(72px,8vw,128px)]">
            <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
              <h2 data-reveal="0" className="m-0 font-display text-[clamp(40px,4.4vw,72px)] font-normal leading-[.92]">
                {t("עוד")} <span className="text-blue">{t("מהצוות")}</span>
              </h2>
              <Link
                data-reveal="100"
                to="/rabbis"
                className="inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-ink/20 px-5 text-[15px] text-ink hover:border-ink"
              >
                {t("לכל הרבנים והמשגיחים")} <span aria-hidden="true">{t("←")}</span>
              </Link>
            </div>
            <ul className="m-0 mt-[clamp(24px,3vw,44px)] grid list-none grid-cols-1 gap-4 p-0 cmp:grid-cols-3">
              {others.map((o, i) => (
                <li key={o.id} data-reveal={String(i * 90)}>
                  <Link
                    to={rabbiPath(o)}
                    className="group flex h-full items-center gap-4 rounded-[28px] bg-paper p-5 text-ink transition-colors hover:bg-tint"
                  >
                    <RabbiPhoto rabbi={o} />
                    <span className="flex flex-col gap-1">
                      <span className="font-display text-[26px] leading-[1.02] group-hover:text-blue">{t(o.name)}</span>
                      <span className="text-[15px] text-muted">{t(o.title)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

export function RabbiNotFound() {
  useKasherMotion();
  return (
    <section className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] py-[clamp(64px,9vw,140px)] text-center cmp:rounded-[32px]">
        <h1 className="m-0 font-display text-[clamp(48px,6vw,96px)] font-normal leading-[.95]">
          <span className="block overflow-hidden pb-[.06em]">
            <span data-line className="block">
              {t("העמוד")} <span className="text-blue">{t("לא נמצא")}</span>
            </span>
          </span>
        </h1>
        <p data-hero-in="100" className="mx-auto mb-0 mt-5 max-w-[460px] text-lg leading-[1.6] text-muted">
          {t("ייתכן שהקישור שגוי. כל רבני הוועד והמשגיחים מופיעים ברשימה.")}
        </p>
        <Link
          data-hero-in="200"
          to="/rabbis"
          className="mt-8 inline-flex h-[52px] items-center gap-2.5 rounded-full bg-ink px-[26px] text-base text-white hover:bg-blue hover:text-white"
        >
          {t("לרבני כשר כשר")} <span aria-hidden="true">{t("←")}</span>
        </Link>
      </div>
    </section>
  );
}
