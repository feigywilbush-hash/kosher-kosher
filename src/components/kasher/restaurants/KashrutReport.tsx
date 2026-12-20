import { sendRequest, SEND_ERROR } from "@/lib/send-request";
import { Consent } from "../Consent";
import { useState, type FormEvent, type ReactNode } from "react";
import type { Restaurant } from "@/data/restaurants";
import { cn } from "@/lib/utils";
import { SiteLink } from "../SiteLink";
import { restaurantPath } from "./paths";
import { t } from "@/i18n";

const TOPICS = [
  "חשש בכשרות המזון או המטבח",
  "תעודת כשרות חסרה או לא בתוקף",
  "משגיח לא נמצא במקום",
  "מוצר או מנה ללא אישור",
  "פרטים לא מעודכנים (שעות, כתובת, טלפון)",
  "אחר",
];

const input =
  "h-14 w-full rounded-[18px] border-[1.5px] border-ink/50 bg-white px-[18px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] placeholder:text-[#757575] hover:border-ink focus:border-blue";
const locked = "cursor-default border-ink/[.08] bg-paper text-ink/80 hover:border-ink/[.08] focus:border-ink/[.08]";

function Field({ id, label, required, className, children }: { id: string; label: string; required?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-sm font-bold">
        {t(label)}
        {required && <span className="text-accent"> *</span>}
      </label>
      {children}
    </div>
  );
}

/** Kashrut report for one restaurant: its details come filled in, the visitor adds what they saw and how to reach them. */
export function KashrutReport({ r }: { r: Restaurant }) {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    setErr("");
    setSending(true);
    try {
      await sendRequest("report", e.currentTarget, "reporter");
      setSent(true);
    } catch {
      setErr(SEND_ERROR);
      return;
    } finally {
      setSending(false);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const where = [r.address, r.city, r.country].filter(Boolean).join(", ");

  return (
    <section
      id="kashrut-report"
      data-screen-label="Kashrut report"
      className="mx-[2.5vw] mt-6 scroll-mt-[90px] text-paper cmp:rounded-[32px] cmp:bg-navy cmp:px-[clamp(20px,4.6vw,80px)] cmp:py-[clamp(36px,5.4vw,88px)]"
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-start gap-6 cmp:gap-[clamp(32px,5vw,88px)]">
        <div data-reveal="0" className="flex flex-col rounded-[32px] bg-navy px-5 py-9 cmp:rounded-none cmp:bg-transparent cmp:p-0 dsk:sticky dsk:top-28">
          <SiteLink to={restaurantPath(r)} className="mb-6 inline-flex items-center gap-2 text-[15px] text-mist hover:text-sky">
            <span aria-hidden="true">{t("→")}</span> {t("חזרה לעמוד המסעדה")}
          </SiteLink>
          <h1 className="m-0 font-display text-[clamp(52px,7.4vw,128px)] font-normal leading-[.92]">
            {t("דיווח")} <span className="text-sky">{t("כשרות")}</span>
          </h1>
          <div className="mt-6 max-w-[480px] space-y-4 text-[clamp(17px,1.3vw,20px)] leading-[1.65] text-mist [text-wrap:pretty]">
            <p className="m-0">
              {t("ראיתם משהו ב")}{t(r.name)} {t("שנוגע לכשרות? כל דיווח מגיע לצוות ועד רבני אירופה ונבדק מול המשגיח האחראי.")}
            </p>
            <p className="m-0">{t("פרטי המסעדה כבר מולאו. נשאר לכתוב מה ראיתם ואיך אפשר לחזור אליכם.")}</p>
          </div>
          <dl className="m-0 mt-[clamp(32px,3.6vw,56px)] border-t border-paper/[.18]">
            {[
              ["מסעדה", r.name],
              ["מיקום", where],
              ["פיקוח", r.supervisor || "ועד רבני אירופה"],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[84px_minmax(0,1fr)] gap-3.5 border-b border-paper/[.14] px-1 py-[18px]">
                <dt className="pt-0.5 text-sm text-sky">{t(k)}</dt>
                <dd className="m-0 text-[17px] leading-[1.45] text-white">{t(v)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div data-reveal="150" className="rounded-[32px] bg-paper p-[clamp(20px,3vw,44px)] pt-9 text-ink cmp:pt-[clamp(20px,3vw,44px)] cmp:rounded-[28px] cmp:bg-white cmp:shadow-[0_40px_80px_-40px_rgba(5,11,30,.8)]">
          {sent ? (
            <div role="status" className="flex min-h-[520px] flex-col items-center justify-center text-center">
              <span aria-hidden="true" className="grid h-[132px] w-[132px] -rotate-[8deg] place-items-center rounded-full border-[2.5px] border-dashed border-blue">
                <span className="grid h-[104px] w-[104px] place-items-center rounded-full bg-blue font-display text-[34px] text-white">{t("התקבל")}</span>
              </span>
              <h2 className="mb-0 mt-8 font-display text-[clamp(36px,3.4vw,52px)] font-normal leading-none">{t("תודה, הדיווח נשלח")}</h2>
              <p className="mx-auto mb-0 mt-4 max-w-[380px] text-[17px] leading-[1.6] text-muted">{t("נבדוק את הדיווח מול המשגיח האחראי, ונחזור אליכם אם נצטרך פרטים נוספים.")}</p>
              <SiteLink
                to={restaurantPath(r)}
                className="mt-8 inline-flex h-12 items-center rounded-full border-[1.5px] border-ink px-[22px] font-bold text-ink hover:bg-ink hover:text-white"
              >
                {t("חזרה לעמוד המסעדה")}
              </SiteLink>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-x-4 gap-y-5 cmp:grid-cols-2">
              <div className="cmp:col-span-2">
                <h2 className="m-0 font-display text-[52px] font-normal leading-[.92] cmp:text-[clamp(32px,2.8vw,44px)] cmp:leading-none">{t("טופס דיווח")}</h2>
                <p className="mb-0 mt-2 text-[15px] text-muted">{t("שדות המסומנים ב-")}<span className="text-accent">*</span> {t("הם שדות חובה")}</p>
              </div>

              <Field id="kr-name" label={t("שם המסעדה")} className="cmp:col-span-2">
                <input id="kr-name" name="restaurant" value={r.name} readOnly className={cn(input, locked)} />
              </Field>
              <Field id="kr-city" label={t("עיר")}>
                <input id="kr-city" name="city" value={r.city} readOnly className={cn(input, locked)} />
              </Field>
              <Field id="kr-country" label={t("מדינה")}>
                <input id="kr-country" name="country" value={r.country} readOnly className={cn(input, locked)} />
              </Field>
              <input type="hidden" name="restaurantId" value={r.id} />

              <div className="my-1 border-t-[1.5px] border-dashed border-ink/25 cmp:col-span-2" />

              <Field id="kr-topic" label={t("נושא הדיווח")} required>
                <span className="relative">
                  <select id="kr-topic" name="topic" required defaultValue="" className={cn(input, "cursor-pointer appearance-none pe-10 invalid:text-[#757575]")}>
                    <option value="" disabled>
                      {t("בחירת נושא")}
                    </option>
                    {TOPICS.map((x) => (
<option key={x} value={x} className="text-ink">{t(x)}</option>
                    ))}
                  </select>
                  <span aria-hidden="true" className="pointer-events-none absolute end-[18px] top-1/2 -translate-y-1/2 text-sm">
                    ▾
                  </span>
                </span>
              </Field>
              <Field id="kr-date" label={t("תאריך הביקור")}>
                <input id="kr-date" name="visitDate" type="date" className={cn(input, "text-start")} />
              </Field>
              <Field id="kr-details" label={t("תיאור הדיווח")} required className="cmp:col-span-2">
                <textarea
                  id="kr-details"
                  name="details"
                  required
                  rows={5}
                  placeholder={t("מה ראיתם, מתי ואיפה במסעדה")}
                  className={cn(input, "h-auto resize-y py-3.5 leading-[1.55]")}
                />
              </Field>
              <Field id="kr-photo" label={t("תמונה (לא חובה)")} className="cmp:col-span-2">
                <input
                  id="kr-photo"
                  name="photo"
                  type="file"
                  accept="image/*"
                  className={cn(input, "flex h-auto items-center py-3 text-[15px] file:me-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:text-white")}
                />
              </Field>

              <div className="my-1 border-t-[1.5px] border-dashed border-ink/25 cmp:col-span-2" />

              <Field id="kr-reporter" label={t("שם המדווח")} required>
                <input id="kr-reporter" name="reporter" required autoComplete="name" className={input} />
              </Field>
              <Field id="kr-phone" label={t("טלפון / וואטסאפ")} required>
                <input id="kr-phone" name="phone" type="tel" required autoComplete="tel" dir="ltr" className={cn(input, "text-right")} />
              </Field>
              <Field id="kr-email" label={t("אימייל")} className="cmp:col-span-2">
                <input id="kr-email" name="email" type="email" autoComplete="email" dir="ltr" className={cn(input, "text-right")} />
              </Field>

              <Consent />
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 cmp:col-span-2">
                <p className="m-0 max-w-[300px] text-[13px] leading-[1.5] text-muted">{t("פרטי המדווח נשמרים אצל הוועד בלבד ולא מועברים למסעדה.")}</p>
                {err && <p role="alert" className="m-0 basis-full text-sm font-bold text-accent">{t(err)}</p>}
                <button type="submit" disabled={sending} className="disabled:opacity-60 inline-flex h-14 cursor-pointer items-center gap-2.5 rounded-full border-none bg-accent px-[30px] text-base font-normal text-white hover:bg-accent-hover">
                  {t("שליחת הדיווח")} <span aria-hidden="true">{t("←")}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
