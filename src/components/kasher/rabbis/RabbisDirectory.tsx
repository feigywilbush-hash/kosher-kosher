import { useState } from "react";
import { cn } from "@/lib/utils";
import { SiteLink } from "../SiteLink";
import { RabbiPhoto } from "./RabbiPhoto";
import { GROUPS, PRESIDENT, RABBIS, RABBI_CONTACT, type Rabbi, type RabbiGroup } from "@/data/rabbis";

const GROUP_LABEL: Record<RabbiGroup, string> = { rabbis: "רבני הארגון", supervision: "השגחה ופיקוח" };

function President() {
  const [failed, setFailed] = useState(false);
  return (
    <article
      data-reveal="0"
      aria-labelledby="president-name"
      className="-mx-[calc(20px-2.5vw)] grid grid-cols-1 gap-[clamp(24px,3.4vw,56px)] rounded-[28px] bg-navy p-[clamp(20px,2.6vw,40px)] text-white cmp:mx-0 cmp:grid-cols-[minmax(0,340px)_minmax(0,1fr)] cmp:items-center"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] bg-deep cmp:aspect-[4/5]">
        {PRESIDENT.photo && !failed ? (
          <img
            src={PRESIDENT.photo}
            alt={`${PRESIDENT.name}`}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-[50%_25%]"
          />
        ) : (
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-[96px] text-sky">
            {PRESIDENT.initials}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-4">
        <span className="self-start rounded-full bg-sky px-3.5 py-1.5 text-sm text-ink">נשיא ועד רבני אירופה</span>
        <h3 id="president-name" className="m-0 font-display text-[clamp(40px,4.4vw,72px)] font-normal leading-[.95]">
          {PRESIDENT.name}
        </h3>
        <p className="m-0 text-[clamp(17px,1.3vw,20px)] text-sky">הרב הראשי של קפריסין ויוון</p>
        <p className="m-0 max-w-[620px] text-[17px] leading-[1.75] text-mist [text-wrap:pretty]">{PRESIDENT.bio}</p>
        <div className="mt-2 flex flex-wrap gap-3">
          <a
            href="https://wa.me/35794305152"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center gap-2.5 rounded-full bg-accent px-6 text-white hover:bg-accent-hover hover:text-white"
          >
            פנייה ללשכת הרב <span aria-hidden="true">←</span>
          </a>
          <SiteLink
            to="/beit-din"
            className="inline-flex h-12 items-center rounded-full border-[1.5px] border-white/70 px-6 font-bold text-white hover:bg-white hover:text-ink"
          >
            בית הדין בראשותו
          </SiteLink>
        </div>
      </div>
    </article>
  );
}

function RabbiCard({ r, i }: { r: Rabbi; i: number }) {
  return (
    <li
      data-reveal={String((i % 3) * 90)}
      className="flex flex-col gap-5 rounded-[28px] bg-paper p-[clamp(22px,2.2vw,34px)] text-ink"
    >
      <div className="flex items-start justify-between gap-4">
        <RabbiPhoto rabbi={r} />
        <span className="rounded-full bg-white px-3.5 py-1.5 text-sm text-blue">{GROUP_LABEL[r.group]}</span>
      </div>
      <div>
        <h3 className="m-0 font-display text-[clamp(28px,2.3vw,36px)] font-normal leading-[1.02]">{r.name}</h3>
        <p className="mb-0 mt-2 text-[17px] font-bold leading-snug">{r.title}</p>
      </div>
      {r.bio && <p className="m-0 text-base leading-[1.65] text-muted [text-wrap:pretty]">{r.bio}</p>}
      {r.regions && (
        <ul aria-label="אזור פעילות" className="m-0 mt-auto flex list-none flex-wrap gap-2 p-0 pt-1">
          {r.regions.map((g) => (
            <li key={g} className="inline-flex items-center gap-1.5 rounded-full border border-ink/[.14] px-3 py-1 text-sm text-muted">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue" />
              {g}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function RabbisDirectory() {
  const [group, setGroup] = useState<RabbiGroup | "all">("all");
  const list = group === "all" ? RABBIS : RABBIS.filter((r) => r.group === group);
  const total = RABBIS.length + 1;

  return (
    <section id="rabbis" data-screen-label="Rabbis" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,7vw,112px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
        <nav aria-label="פירורי לחם" data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            דף הבית
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            רבני כשר כשר
          </span>
        </nav>

        {/* Hero */}
        <div className="mt-[clamp(28px,4vw,64px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <div>
            <h1 className="m-0 font-display text-[clamp(68px,11vw,196px)] font-normal leading-[.86]">
              <span className="block overflow-hidden pb-[.06em]">
                <span data-line className="block">
                  רבני <span className="text-blue">כשר כשר</span>
                </span>
              </span>
            </h1>
            <p data-hero-in="0" className="mb-0 mt-3 text-[clamp(17px,1.3vw,20px)] text-muted">
              ועד רבני אירופה שע״י תפארת ישראל
            </p>
          </div>
          <div data-hero-in="100" className="w-[min(100%,440px)]">
            <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">
              אתר כשר כשר פועל בהכוונת רבני ועד רבני אירופה, מתוך מטרה לתת לציבור מענה כשרותי מקצועי, ברור ואחראי בארץ ובעולם.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <SiteLink to="/qa" className="inline-flex h-14 items-center gap-2.5 rounded-full bg-accent px-[30px] text-base text-white hover:bg-accent-hover hover:text-white">
                שאלה לרב <span aria-hidden="true">←</span>
              </SiteLink>
              <a href="#team" className="inline-flex h-14 items-center rounded-full border-[1.5px] border-ink px-[26px] font-bold text-ink hover:bg-ink hover:text-white">
                הכירו את הרבנים
              </a>
            </div>
          </div>
        </div>

        {/* Quick facts */}
        <dl data-hero-in="200" className="-mx-[calc(20px-2.5vw)] mb-0 mt-[clamp(40px,4.4vw,72px)] grid grid-cols-1 gap-px overflow-hidden rounded-[24px] bg-ink/[.08] cmp:mx-0 cmp:grid-cols-3">
          <div className="flex flex-col gap-1.5 bg-paper px-6 py-5">
            <dt className="text-sm text-muted">רבנים, משגיחים ומפקחים</dt>
            <dd className="m-0 text-lg font-bold tabular-nums">{total} אנשי הלכה ומקצוע</dd>
          </div>
          <div className="flex flex-col gap-1.5 bg-paper px-6 py-5">
            <dt className="text-sm text-muted">אזורי פעילות</dt>
            <dd className="m-0 text-lg font-bold">קפריסין · יוון · אירופה · אסיה</dd>
          </div>
          <div className="flex flex-col gap-1.5 bg-paper px-6 py-5">
            <dt className="text-sm text-muted">שאלות בכשרות</dt>
            <dd className="m-0 text-lg font-bold">
              <SiteLink to="/qa" className="text-blue hover:text-accent">
                למאגר השאלות והתשובות ←
              </SiteLink>
            </dd>
          </div>
        </dl>

        {/* President */}
        <div id="president" className="mt-[clamp(72px,8vw,128px)] scroll-mt-28">
          <h2 data-reveal="0" className="m-0 mb-[clamp(24px,3vw,44px)] font-display text-[clamp(44px,5vw,84px)] font-normal leading-[.92]">
            בראש <span className="text-blue">הוועד</span>
          </h2>
          <President />
        </div>

        {/* Team */}
        <div id="team" className="mt-[clamp(72px,8vw,128px)] scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
            <h2 data-reveal="0" className="m-0 font-display text-[clamp(44px,5vw,84px)] font-normal leading-[.92]">
              הרבנים <span className="text-blue">והמשגיחים</span>
            </h2>
            <div data-reveal="100" role="group" aria-label="סינון לפי תפקיד" className="flex flex-wrap gap-2">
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
                    {g.label}
                    <span className={cn("tabular-nums text-sm", on ? "text-mist" : "text-muted")}>{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <p aria-live="polite" className="sr-only">
            מוצגים {list.length} רבנים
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
              <h2 className="m-0 font-display text-[clamp(32px,2.8vw,44px)] font-normal leading-none">פנייה לרבני הוועד</h2>
              <p className="mb-0 mt-3 text-[17px] leading-[1.65] text-muted [text-wrap:pretty]">
                שאלה בכשרות, בקשה להשגחה או תיאום עם רב באזור שלכם. כותבים לנו ונחזור אליכם.
              </p>
            </div>
            <SiteLink to="/qa" className="inline-flex h-12 items-center gap-2.5 rounded-full border-[1.5px] border-ink px-[22px] font-bold text-ink hover:bg-ink hover:text-white">
              שליחת שאלה לרב <span aria-hidden="true">←</span>
            </SiteLink>
          </div>
          <dl className="mb-0 mt-6 grid grid-cols-1 gap-x-8 gap-y-4 border-t border-ink/[.12] pt-6 cmp:grid-cols-2 dsk:grid-cols-4">
            {RABBI_CONTACT.map((c) => (
              <div key={c.k} className="flex flex-col gap-1">
                <dt className="text-sm text-muted">{c.k}</dt>
                <dd className="m-0 text-lg font-bold">
                  {"href" in c ? (
                    <a
                      href={c.href}
                      dir={c.ltr ? "ltr" : undefined}
                      {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="break-all text-ink hover:text-blue"
                    >
                      {c.v}
                    </a>
                  ) : (
                    <span dir={c.ltr ? "ltr" : undefined}>{c.v}</span>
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
