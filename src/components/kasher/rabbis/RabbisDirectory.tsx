import { useState } from "react";
import { Lines, PageTitle } from "../PageText";
import { pageText } from "@/data/pages";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { SiteLink } from "../SiteLink";
import { RabbiPhoto } from "./RabbiPhoto";
import { GROUPS, PRESIDENT, RABBIS, RABBI_CONTACT, rabbiPath, type Rabbi, type RabbiGroup } from "@/data/rabbis";
import { t, initialsIn } from "@/i18n";

const GROUP_LABEL: Record<RabbiGroup, string> = { rabbis: "רבני הארגון", supervision: "השגחה ופיקוח" };

function President() {
  const [failed, setFailed] = useState(false);
  return (
    <article
      data-reveal="0"
      aria-labelledby="president-name"
      className="-mx-[calc(20px-2.5vw)] grid grid-cols-1 gap-[clamp(24px,3.4vw,56px)] rounded-[28px] bg-paper p-[clamp(20px,2.6vw,40px)] text-ink cmp:mx-0 cmp:grid-cols-[minmax(0,340px)_minmax(0,1fr)] cmp:items-center"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] bg-tint cmp:aspect-[4/5]">
        {PRESIDENT.photo && !failed ? (
          <img
            src={PRESIDENT.photo}
            alt={t(PRESIDENT.name)}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-[50%_25%]"
          />
        ) : (
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-[96px] text-blue">
            {initialsIn(PRESIDENT.name, PRESIDENT.initials)}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-4">
        <h3 id="president-name" className="m-0 font-display text-[clamp(36px,3.4vw,56px)] font-normal leading-[.95]">
          {t(PRESIDENT.name)}
        </h3>
        <p className="-mt-2 mb-0 font-display text-[clamp(36px,3.4vw,56px)] leading-[1.02] text-blue">
          <span className="block">{t("הרב הראשי של קפריסין ויוון")}</span>
          <span className="block">{t("נשיא ועד רבני אירופה")}</span>
        </p>
        <p className="m-0 max-w-[620px] text-[17px] leading-[1.75] text-muted [text-wrap:pretty]">{t(PRESIDENT.bio)}</p>
        <Link
          to={rabbiPath(PRESIDENT)}
          className="inline-flex h-12 w-fit items-center gap-2.5 rounded-full bg-ink px-6 text-base text-white hover:bg-blue hover:text-white"
        >
          {t("לעמוד האישי")} <span aria-hidden="true">{t("←")}</span>
        </Link>
      </div>
    </article>
  );
}

function RabbiCard({ r, i }: { r: Rabbi; i: number }) {
  return (
    <li
      data-reveal={String((i % 3) * 90)}
      className="group relative flex flex-col gap-5 rounded-[28px] bg-paper p-[clamp(22px,2.2vw,34px)] text-ink transition-colors hover:bg-tint"
    >
      <div className="flex items-start justify-between gap-4">
        <RabbiPhoto rabbi={r} />
        <span className="rounded-full bg-white px-3.5 py-1.5 text-sm text-blue">{t(GROUP_LABEL[r.group])}</span>
      </div>
      <div>
        <h3 className="m-0 font-display text-[clamp(28px,2.3vw,36px)] font-normal leading-[1.02]">
          <Link to={rabbiPath(r)} className="text-ink after:absolute after:inset-0 after:rounded-[28px] group-hover:text-blue">
            {t(r.name)}
          </Link>
        </h3>
        <p className="mb-0 mt-2 text-[19px] leading-snug text-blue">{t(r.title)}</p>
      </div>
      {r.bio && <p className="m-0 text-[17px] leading-[1.65] text-muted [text-wrap:pretty]">{t(r.bio)}</p>}
      {r.regions && (
        <ul aria-label={t("אזור פעילות")} className="m-0 mt-auto flex list-none flex-wrap gap-2 p-0 pt-1">
          {r.regions.map((g) => (
            <li key={g} className="inline-flex items-center gap-1.5 rounded-full border border-ink/[.14] px-3 py-1 text-sm text-muted">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue" />
              {t(g)}
            </li>
          ))}
        </ul>
      )}
      <span aria-hidden="true" className={cn("text-[15px] text-blue", !r.regions && "mt-auto")}>
        {t("לעמוד האישי ←")}
      </span>
    </li>
  );
}

export function RabbisDirectory() {
  const [group, setGroup] = useState<RabbiGroup | "all">("all");
  const list = group === "all" ? RABBIS : RABBIS.filter((r) => r.group === group);

  return (
    <section id="rabbis" data-screen-label="Rabbis" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,7vw,112px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
        <nav aria-label={t("פירורי לחם")} data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            {t("דף הבית")}
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            {t("רבני כשר כשר")}
          </span>
        </nav>

        {/* Hero */}
        <div className="mt-[clamp(28px,4vw,64px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <div>
            <h1 className="m-0 font-display text-[clamp(68px,11vw,196px)] font-normal leading-[.86]">
              <span className="block overflow-hidden pb-[.06em]">
                <span data-line className="block">
                  <PageTitle page="rabbis" />
                </span>
              </span>
            </h1>
            <p data-hero-in="0" className="mb-0 mt-3 text-[clamp(17px,1.3vw,20px)] text-muted">
              {pageText("rabbis", "intro")}
            </p>
          </div>
          <div data-hero-in="100" className="w-[min(100%,440px)]">
            <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">
              {t("אתר כשר כשר פועל בהכוונת רבני ועד רבני אירופה, מתוך מטרה לתת לציבור מענה כשרותי מקצועי, ברור ואחראי בארץ ובעולם.")}
            </p>
          </div>
        </div>

        {/* President */}
        <div id="president" className="mt-[clamp(72px,8vw,128px)] scroll-mt-28">
          <h2 data-reveal="0" className="m-0 mb-[clamp(24px,3vw,44px)] font-display text-[clamp(44px,5vw,84px)] font-normal leading-[.92]">
            {t("בראש")} <span className="text-blue">{t("הוועד")}</span>
          </h2>
          <President />
        </div>

        {/* Team */}
        <div id="team" className="mt-[clamp(72px,8vw,128px)] scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
            <h2 data-reveal="0" className="m-0 font-display text-[clamp(44px,5vw,84px)] font-normal leading-[.92]">
              {t("הרבנים")} <span className="text-blue">{t("והמשגיחים")}</span>
            </h2>
            <div data-reveal="100" role="group" aria-label={t("סינון לפי תפקיד")} className="flex flex-wrap gap-2">
              {GROUPS.map((g) => {
                const on = g.id === group;
                const count = g.id === "all" ? RABBIS.length : RABBIS.filter((r) => r.group === g.id).length;
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setGroup(g.id)}
                    className={cn(
                      "inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] px-5 text-[15px] transition-colors duration-200",
                      on ? "border-ink bg-ink text-white" : "border-ink/20 bg-transparent text-ink hover:border-ink",
                    )}
                  >
                    {t(g.label)}
                    <span className={cn("tabular-nums text-sm", on ? "text-mist" : "text-muted")}>{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <p aria-live="polite" className="sr-only">
            {t("מוצגים")} {list.length} {t("רבנים")}
          </p>
          <ul className="m-0 mt-[clamp(24px,3vw,44px)] grid list-none grid-cols-1 gap-4 p-0 cmp:grid-cols-2 dsk:grid-cols-3">
            {list.map((r, i) => (
              <RabbiCard key={r.id} r={r} i={i} />
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div
          id="rabbis-contact"
          data-reveal="0"
          className="-mx-[calc(20px-2.5vw)] mt-[clamp(72px,8vw,128px)] scroll-mt-28 rounded-[28px] bg-paper p-[clamp(20px,2.6vw,40px)] cmp:mx-0"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <div className="max-w-[600px]">
              <h2 className="m-0 font-display text-[clamp(32px,2.8vw,44px)] font-normal leading-none">{t("פנייה לרבני הוועד")}</h2>
              <p className="mb-0 mt-3 text-[17px] leading-[1.65] text-muted [text-wrap:pretty]">
                {t("שאלה בכשרות, בקשה להשגחה או תיאום עם רב באזור שלכם. כותבים לנו ונחזור אליכם.")}
              </p>
            </div>
          </div>
          <dl className="mb-0 mt-6 grid grid-cols-1 gap-x-8 gap-y-4 border-t border-ink/[.12] pt-6 cmp:grid-cols-2 dsk:grid-cols-4">
            {RABBI_CONTACT.map((c) => (
              <div key={c.k} className="flex flex-col gap-1">
                <dt className="text-sm text-muted">{t(c.k)}</dt>
                <dd className="m-0 text-lg font-bold">
                  {"href" in c ? (
                    <a
                      href={c.href}
                      dir={c.ltr ? "ltr" : undefined}
                      {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="break-all text-ink hover:text-blue"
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
      </div>
    </section>
  );
}
