import { useState, type FormEvent, type ReactNode } from "react";
import { Consent } from "../Consent";
import { cn } from "@/lib/utils";
import { sendRequest, SEND_ERROR } from "@/lib/send-request";
import { SiteLink } from "../SiteLink";
import { t } from "@/i18n";

export type SuggestKind = "hotel" | "supermarket";

const COPY: Record<SuggestKind, { title: string; accent: string; lead: string; name: string; thanks: string }> = {
  hotel: {
    title: "מכירים מלון",
    accent: "כשר?",
    lead: "מלון כשר, מלון עם מטבח כשר או מלון שמגיש ארוחות כשרות בהזמנה. ספרו לנו, צוות הוועד יבדוק את הכשרות, ואם הכל תקין המלון יופיע באתר.",
    name: "שם המלון",
    thanks: "נבדוק את המלון מול הגוף המשגיח ונעדכן אתכם.",
  },
  supermarket: {
    title: "מכירים סופר עם",
    accent: "מוצרים כשרים?",
    lead: "רשת או סניף שמוכרים מוצרים מהרשימה הכשרה. ספרו לנו איפה, ונוסיף את הרשת לעמוד הסופרמרקטים.",
    name: "שם הרשת או החנות",
    thanks: "נבדוק ונוסיף את הרשת לרשימה.",
  },
};

const SCOPES = ["מלון כשר", "מטבח כשר", "מסעדה כשרה במלון", "ארוחות כשרות בהזמנה", "לא בטוח"];

const input =
  "h-14 w-full rounded-[18px] border-[1.5px] border-ink/50 bg-white px-[18px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] placeholder:text-[#757575] hover:border-ink focus:border-blue";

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

/** "Suggest a hotel / supermarket" form. Goes to the admin's request inbox. */
export function SuggestPlace({ kind }: { kind: SuggestKind }) {
  const c = COPY[kind];
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    setErr("");
    setSending(true);
    try {
      await sendRequest(kind, e.currentTarget, "contact");
      setSent(true);
    } catch {
      setErr(t(SEND_ERROR));
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mx-[2.5vw] mt-6 text-paper cmp:rounded-[32px] cmp:bg-navy cmp:px-[clamp(20px,4.6vw,80px)] cmp:py-[clamp(36px,5.4vw,88px)]">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-start gap-6 cmp:gap-[clamp(32px,5vw,88px)]">
        <div className="flex flex-col rounded-[32px] bg-navy px-5 py-9 cmp:rounded-none cmp:bg-transparent cmp:p-0 dsk:sticky dsk:top-28">
          <h1 className="m-0 font-display text-[clamp(52px,7.4vw,128px)] font-normal leading-[.92]">
            {t(c.title)} <span className="text-sky">{t(c.accent)}</span>
          </h1>
          <p className="mb-0 mt-6 max-w-[480px] text-[clamp(17px,1.3vw,20px)] leading-[1.65] text-mist [text-wrap:pretty]">{t(c.lead)}</p>
        </div>

        <div className="rounded-[32px] bg-paper p-[clamp(20px,3vw,44px)] pt-9 text-ink cmp:rounded-[28px] cmp:bg-white cmp:pt-[clamp(20px,3vw,44px)] cmp:shadow-[0_40px_80px_-40px_rgba(5,11,30,.8)]">
          {sent ? (
            <div role="status" className="flex min-h-[460px] flex-col items-center justify-center text-center">
              <span aria-hidden="true" className="grid h-[132px] w-[132px] -rotate-[8deg] place-items-center rounded-full border-[2.5px] border-dashed border-blue">
                <span className="grid h-[104px] w-[104px] place-items-center rounded-full bg-blue font-display text-[34px] text-white">{t("התקבל")}</span>
              </span>
              <h2 className="mb-0 mt-8 font-display text-[clamp(36px,3.4vw,52px)] font-normal leading-none">{t("תודה, קיבלנו")}</h2>
              <p className="mx-auto mb-0 mt-4 max-w-[380px] text-[17px] leading-[1.6] text-muted">{t(c.thanks)}</p>
              <SiteLink to="/" className="mt-8 inline-flex h-12 items-center rounded-full border-[1.5px] border-ink px-[22px] font-bold text-ink hover:bg-ink hover:text-white">
                {t("לדף הבית")}
              </SiteLink>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-x-4 gap-y-5 cmp:grid-cols-2">
              <Field id="sp-name" label={t(c.name)} required className="cmp:col-span-2">
                <input id="sp-name" name="name" required className={input} />
              </Field>
              <Field id="sp-country" label={t("מדינה")} required>
                <input id="sp-country" name="country" required className={input} />
              </Field>
              <Field id="sp-city" label={t("עיר")}>
                <input id="sp-city" name="city" className={input} />
              </Field>
              {kind === "hotel" && (
                <Field id="sp-scope" label={t("מה כשר שם")} className="cmp:col-span-2">
                  <select id="sp-scope" name="kosherScope" defaultValue="" className={cn(input, "cursor-pointer")}>
                    <option value="" disabled>
                      {t("בחירה")}
                    </option>
                    {SCOPES.map((s) => (
                      <option key={s}>{t(s)}</option>
                    ))}
                  </select>
                </Field>
              )}
              <Field id="sp-site" label={t("אתר או קישור למפה")} className="cmp:col-span-2">
                <input id="sp-site" name="website" type="url" dir="ltr" placeholder="https://" className={cn(input, "text-right")} />
              </Field>
              <Field id="sp-photo" label={t("תמונה (תעודת כשרות, שלט, מדף)")} className="cmp:col-span-2">
                <input id="sp-photo" name="photo" type="file" accept="image/*" multiple className="text-[15px] text-muted file:me-3 file:h-11 file:cursor-pointer file:rounded-full file:border-[1.5px] file:border-solid file:border-ink/20 file:bg-white file:px-5 file:font-bold file:text-ink" />
              </Field>

              <div className="my-1 border-t-[1.5px] border-dashed border-ink/25 cmp:col-span-2" />

              <Field id="sp-contact" label={t("השם שלכם")}>
                <input id="sp-contact" name="contact" autoComplete="name" className={input} />
              </Field>
              <Field id="sp-phone" label={t("טלפון / וואטסאפ")}>
                <input id="sp-phone" name="phone" type="tel" autoComplete="tel" dir="ltr" className={cn(input, "text-right")} />
              </Field>
              <Field id="sp-notes" label={t("הערות")} className="cmp:col-span-2">
                <input id="sp-notes" name="notes" className={input} />
              </Field>

              <Consent />
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 cmp:col-span-2">
                <p className="m-0 max-w-[300px] text-[13px] leading-[1.5] text-muted">{t("שום דבר לא מתפרסם לפני בדיקה ואישור של הוועד.")}</p>
                {err && <p role="alert" className="m-0 basis-full text-sm font-bold text-accent">{t(err)}</p>}
                <button type="submit" disabled={sending} className="inline-flex h-14 cursor-pointer items-center gap-2.5 rounded-full border-none bg-accent px-[30px] text-base font-normal text-white hover:bg-accent-hover disabled:opacity-60">
                  {sending ? t("שולח…") : t("שליחה")} <span aria-hidden="true">{t("←")}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
