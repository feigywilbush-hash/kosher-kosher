import { useState } from "react";
import { cn } from "@/lib/utils";
import { SiteLink } from "../SiteLink";
import { AREAS, DAYANIM, FEE, STEPS } from "./data";

/** Round "seal" with the dayan's initials (no portraits yet). */
function Seal({ initials, dark }: { initials: string; dark?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid h-[76px] w-[76px] flex-none place-items-center rounded-full border-[1.5px] border-dashed",
        dark ? "border-sky/60" : "border-blue/40",
      )}
    >
      <span className={cn("grid h-[60px] w-[60px] place-items-center rounded-full font-display text-[26px] leading-none", dark ? "bg-sky text-ink" : "bg-white text-blue")}>
        {initials}
      </span>
    </span>
  );
}

function Agreement() {
  const [open, setOpen] = useState(false);
  return (
    <div id="agreement" className="scroll-mt-28 rounded-[28px] bg-paper p-[clamp(20px,2.6vw,40px)]">
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <div className="max-w-[640px]">
          <h3 className="m-0 font-display text-[clamp(32px,2.8vw,44px)] font-normal leading-none">הסכם בוררות</h3>
          <p className="mb-0 mt-3 text-[17px] leading-[1.65] text-muted [text-wrap:pretty]">
            הצדדים מקבלים על עצמם את הסכם הבוררות ואת סמכות בית הדין לדון ולפסוק בענייניהם. ההסכמה להסכם היא חלק מהגשת התביעה.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="agreement-text"
          className="inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full border-[1.5px] border-ink bg-transparent px-[22px] font-bold text-ink hover:bg-ink hover:text-white"
        >
          {open ? "סגירת ההסכם" : "לקריאת ההסכם המלא"}
          <span aria-hidden="true" className={cn("transition-transform duration-[250ms]", open && "rotate-180")}>
            ▾
          </span>
        </button>
      </div>
      <div id="agreement-text" role="region" aria-label="נוסח הסכם הבוררות" hidden={!open} className="mt-6 border-t border-ink/[.12] pt-6">
        <span className="inline-block rounded-full bg-accent/10 px-2.5 py-0.5 text-[13px] text-accent">נוסח לדוגמה, ממתין לנוסח הרשמי</span>
        {/* TODO: replace with the official arbitration agreement text from the Beit Din. */}
        <ol className="mb-0 mt-4 max-w-[760px] list-decimal space-y-3 ps-5 text-[17px] leading-[1.7] text-ink marker:text-blue">
          <li>הצדדים ממנים את בית דין צדק ועד רבני אירופה לדון ולפסוק בעניין שביניהם על פי דין תורה.</li>
          <li>בית הדין רשאי לפסוק בדין, בפשרה הקרובה לדין או בפשרה, לפי שיקול דעתו.</li>
          <li>הצדדים מתחייבים לקיים את פסק הדין במלואו ובמועדו.</li>
        </ol>
      </div>
    </div>
  );
}

export function BeitDinIntro() {
  return (
    <section id="beit-din" data-screen-label="Beit Din" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,7vw,112px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
        <nav aria-label="פירורי לחם" data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            דף הבית
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            בית הדין
          </span>
        </nav>

        {/* Hero: where am I, what's special, what's next */}
        <div className="mt-[clamp(28px,4vw,64px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <div>
            <h1 className="m-0 font-display text-[clamp(68px,11vw,196px)] font-normal leading-[.86]">
              <span className="block overflow-hidden pb-[.06em]">
                <span data-line className="block">
                  בית דין <span className="text-blue">צדק</span>
                </span>
              </span>
            </h1>
            <p data-hero-in="0" className="mb-0 mt-3 text-[clamp(17px,1.3vw,20px)] text-muted">
              ועד רבני אירופה שע״י תפארת ישראל
            </p>
          </div>
          <div data-hero-in="100" className="w-[min(100%,440px)]">
            <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">
              בית הדין עוסק בדיני ממונות, בוררות ופשרה על פי דין תורה. מגישים תביעה אונליין, ורבני בית הדין מלווים את התיק עד פסק הדין.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#claim" className="inline-flex h-14 items-center gap-2.5 rounded-full bg-accent px-[30px] text-base text-white hover:bg-accent-hover hover:text-white">
                הגשת תביעה <span aria-hidden="true">←</span>
              </a>
              <a href="#my-claims" className="inline-flex h-14 items-center rounded-full border-[1.5px] border-ink px-[26px] font-bold text-ink hover:bg-ink hover:text-white">
                התביעות שלי
              </a>
            </div>
          </div>
        </div>

        {/* Quick facts strip */}
        <dl data-hero-in="200" className="-mx-[calc(20px-2.5vw)] mb-0 mt-[clamp(40px,4.4vw,72px)] grid grid-cols-1 gap-px overflow-hidden rounded-[24px] bg-ink/[.08] cmp:mx-0 cmp:grid-cols-3">
          <div className="flex flex-col gap-1.5 bg-paper px-6 py-5">
            <dt className="text-sm text-muted">תחומי דיון</dt>
            <dd className="m-0 text-lg font-bold">{AREAS.join(" · ")}</dd>
          </div>
          <div className="flex flex-col gap-1.5 bg-paper px-6 py-5">
            <dt className="text-sm text-muted">אגרת בית הדין</dt>
            <dd className="m-0 text-lg font-bold">
              <span dir="ltr" className="tabular-nums">{FEE}</span> <span className="font-normal text-muted">· משולמת רק אחרי אישור התביעה</span>
            </dd>
          </div>
          <div className="flex flex-col gap-1.5 bg-paper px-6 py-5">
            <dt className="text-sm text-muted">פסקי דין</dt>
            <dd className="m-0 text-lg font-bold">
              <a href="#rulings" className="text-blue hover:text-accent">
                למאגר פסקי הדין ←
              </a>
            </dd>
          </div>
        </dl>

        {/* The panel */}
        <div id="panel" className="mt-[clamp(72px,8vw,128px)] scroll-mt-28">
          <h2 data-reveal="0" className="m-0 font-display text-[clamp(44px,5vw,84px)] font-normal leading-[.92]">
            הרכב <span className="text-blue">בית הדין</span>
          </h2>
          <ul className="m-0 mt-[clamp(24px,3vw,44px)] grid list-none grid-cols-1 gap-4 p-0 cmp:grid-cols-3">
            {DAYANIM.map((d, i) => {
              const head = "head" in d && d.head;
              return (
                <li
                  key={d.name}
                  data-reveal={String(i * 100)}
                  className={cn(
                    "flex flex-col justify-between gap-6 rounded-[28px] cmp:min-h-[260px] cmp:gap-8 p-[clamp(22px,2.2vw,34px)]",
                    head ? "bg-navy text-white" : "bg-paper text-ink",
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <Seal initials={d.initials} dark={head} />
                    <span className={cn("rounded-full px-3.5 py-1.5 text-sm", head ? "bg-sky text-ink" : "bg-white text-blue")}>{d.role}</span>
                  </div>
                  <div>
                    <h3 className="m-0 font-display text-[clamp(30px,2.5vw,40px)] font-normal leading-none">{d.name}</h3>
                    <p className={cn("mb-0 mt-2.5 text-base", head ? "text-mist" : "text-muted")}>{"sub" in d ? d.sub : "דיין בבית הדין"}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Process */}
        <div id="process" className="mt-[clamp(72px,8vw,128px)] scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
            <h2 data-reveal="0" className="m-0 font-display text-[clamp(44px,5vw,84px)] font-normal leading-[.92]">
              איך מגישים <span className="text-blue">תביעה</span>
            </h2>
            <p data-reveal="100" className="m-0 max-w-[400px] text-[17px] leading-[1.6] text-muted">ארבעה שלבים, מהטופס ועד כתב תביעה רשמי. האגרה משולמת רק אחרי שבית הדין אישר את התביעה.</p>
          </div>
          <ol className="m-0 mt-[clamp(24px,3vw,44px)] grid list-none grid-cols-1 border-t border-ink/[.16] p-0 cmp:grid-cols-2 dsk:grid-cols-4">
            {STEPS.map((s, i) => (
              <li
                key={s.n}
                data-reveal={String(i * 80)}
                className="grid grid-cols-[44px_minmax(0,1fr)] gap-3.5 border-b border-ink/[.12] px-1 py-6 dsk:flex dsk:flex-col dsk:gap-4 dsk:border-b-0 dsk:pe-6 dsk:pt-7"
              >
                <span className="pt-1 font-body text-[13px] tabular-nums text-blue">{s.n}</span>
                <span className="flex flex-col gap-1.5">
                  <span className="text-[clamp(20px,1.6vw,24px)] font-bold leading-tight">{s.t}</span>
                  <span className="text-base leading-[1.55] text-muted [text-wrap:pretty]">{s.d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div data-reveal="0" className="-mx-[calc(20px-2.5vw)] mt-[clamp(48px,5vw,80px)] cmp:mx-0">
          <Agreement />
        </div>
      </div>
    </section>
  );
}
