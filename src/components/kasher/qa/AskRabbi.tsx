import { sendRequest, SEND_ERROR } from "@/lib/send-request";
import { Consent } from "../Consent";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { QA_TOPICS, type QaTopic } from "@/data/qa";
import { t } from "@/i18n";

const STEPS = [
  { n: "01", t: "כותבים את השאלה", d: "בפירוט, עם כל מה שהרב צריך לדעת." },
  { n: "02", t: "רבני כשר כשר עונים", d: "השאלה מגיעה לרב שאחראי על התחום, והתשובה נשלחת אליכם ומתפרסמת באתר." },
];

const input =
  "h-14 w-full rounded-[18px] border-[1.5px] border-ink/50 bg-white px-[18px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] placeholder:text-[#757575] hover:border-ink focus:border-blue";

function Field({ id, label, required, hint, className, children }: { id: string; label: string; required?: boolean; hint?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm font-bold">
        <span>
          {t(label)}
          {required && <span className="text-accent"> *</span>}
        </span>
        {hint && <span className="font-normal text-muted">{t(hint)}</span>}
      </label>
      {children}
    </div>
  );
}

export type AskPrefill = { topic?: QaTopic; question?: string; n: number };

function AskForm({ prefill }: { prefill: AskPrefill }) {
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [text, setText] = useState(prefill.question ?? "");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    setErr("");
    setSending(true);
    try {
      await sendRequest("question", e.currentTarget, "name");
      setSent(true);
    } catch {
      setErr(t(SEND_ERROR));
      return;
    } finally {
      setSending(false);
    }
  };

  if (sent)
    return (
      <div role="status" className="flex min-h-[520px] flex-col items-center justify-center text-center">
        <span aria-hidden="true" className="grid h-[132px] w-[132px] -rotate-[8deg] place-items-center rounded-full border-[2.5px] border-dashed border-blue">
          <span className="grid h-[104px] w-[104px] place-items-center rounded-full bg-blue font-display text-[34px] text-white">{t("התקבל")}</span>
        </span>
        <h3 className="mb-0 mt-8 font-display text-[clamp(36px,3.4vw,52px)] font-normal leading-none">{t("תודה, השאלה נשלחה לרב")}</h3>
        <p className="mx-auto mb-0 mt-4 max-w-[380px] text-[17px] leading-[1.6] text-muted">{t("רבני הוועד יחזרו אליכם עם תשובה בטלפון או במייל שהשארתם.")}</p>
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setText("");
          }}
          className="mt-8 h-12 cursor-pointer rounded-full border-[1.5px] border-ink bg-transparent px-[22px] font-bold hover:bg-ink hover:text-white"
        >
          {t("שאלה נוספת")}
        </button>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-x-4 gap-y-5 cmp:grid-cols-2">
      <div className="cmp:col-span-2">
        <h3 className="m-0 font-display text-[52px] font-normal leading-[.92] cmp:text-[clamp(32px,2.8vw,44px)] cmp:leading-none">{t("שאלה לרב")}</h3>
        <p className="mb-0 mt-2 text-[15px] text-muted">
          {t("שדות המסומנים ב-")}<span className="text-accent">*</span> {t("הם שדות חובה")}
        </p>
      </div>

      <Field id={id("topic")} label={t("נושא")} className="cmp:col-span-2">
        <span className="relative">
          <select id={id("topic")} name="topic" defaultValue={prefill.topic ?? ""} className={cn(input, "cursor-pointer appearance-none pe-10")}>
            <option value="">{t("כללי")}</option>
            {QA_TOPICS.map((x) => (
<option key={x} value={x}>{t(x)}</option>
            ))}
          </select>
          <span aria-hidden="true" className="pointer-events-none absolute end-[18px] top-1/2 -translate-y-1/2 text-sm">
            ▾
          </span>
        </span>
      </Field>
      <Field id={id("q")} label={t("השאלה")} required hint={`${text.length}/1000`} className="cmp:col-span-2">
        <textarea
          id={id("q")}
          name="question"
          required
          maxLength={1000}
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("פרטו את השאלה: מה קרה, איפה, ואיזה מוצר או מסעדה מדובר")}
          className={cn(input, "h-auto min-h-[168px] resize-y py-4 leading-[1.6]")}
        />
      </Field>

      <div className="my-1 border-t-[1.5px] border-dashed border-ink/25 cmp:col-span-2" />

      <Field id={id("name")} label={t("שם")} required>
        <input id={id("name")} name="name" required autoComplete="name" className={input} />
      </Field>
      <Field id={id("phone")} label={t("טלפון / וואטסאפ")} required>
        <input id={id("phone")} name="phone" type="tel" required autoComplete="tel" dir="ltr" className={cn(input, "text-right")} />
      </Field>
      <Field id={id("email")} label={t("אימייל")} className="cmp:col-span-2">
        <input id={id("email")} name="email" type="email" autoComplete="email" dir="ltr" className={cn(input, "text-right")} />
      </Field>

      <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-[1.5] cmp:col-span-2">
        <input type="checkbox" name="publish" value="yes" className="mt-0.5 h-5 w-5 flex-none cursor-pointer accent-[hsl(var(--blue))]" />
        <span>{t("אפשר לפרסם את השאלה והתשובה במאגר, בלי שם ופרטים מזהים.")}</span>
      </label>

      <Consent />
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 cmp:col-span-2">
        <p className="m-0 max-w-[300px] text-[13px] leading-[1.5] text-muted">{t("הפרטים ישמשו רק כדי לחזור אליכם עם תשובה.")}</p>
        {err && <p role="alert" className="m-0 basis-full text-sm font-bold text-accent">{t(err)}</p>}
        <button type="submit" disabled={sending} className="disabled:opacity-60 inline-flex h-14 cursor-pointer items-center gap-2.5 rounded-full border-none bg-accent px-[30px] text-base font-normal text-white hover:bg-accent-hover">
          {t("שליחה לרב")} <span aria-hidden="true">{t("←")}</span>
        </button>
      </div>
    </form>
  );
}

export function AskRabbi({ prefill }: { prefill: AskPrefill }) {
  return (
    <section
      id="ask"
      data-screen-label="Ask the rabbi"
      className="mx-[2.5vw] mt-6 scroll-mt-[90px] text-paper cmp:rounded-[32px] cmp:bg-navy cmp:px-[clamp(20px,4.6vw,80px)] cmp:py-[clamp(36px,5.4vw,88px)]"
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-start gap-6 cmp:gap-[clamp(32px,5vw,88px)]">
        <div data-reveal="0" className="flex flex-col rounded-[32px] bg-navy px-5 py-9 cmp:rounded-none cmp:bg-transparent cmp:p-0 dsk:sticky dsk:top-28">
          <h2 className="m-0 font-display text-[clamp(52px,7.4vw,128px)] font-normal leading-[.92] [text-wrap:balance]">
            {t("לא מצאתם?")} <span className="text-sky">{t("שאלו את הרב")}</span>
          </h2>
          <div className="mt-6 max-w-[480px] text-[clamp(17px,1.3vw,20px)] leading-[1.65] text-mist [text-wrap:pretty]">
            <p className="m-0">{t("כל שאלה בכשרות, מהמטבח בבית ועד מסעדה בחו״ל. רבני ועד רבני אירופה יענו לכם אישית.")}</p>
          </div>
          <ol className="m-0 mt-[clamp(32px,3.6vw,56px)] list-none border-t border-paper/[.18] p-0">
            {STEPS.map((s) => (
              <li key={s.n} className="grid grid-cols-[44px_minmax(0,1fr)] gap-3.5 border-b border-paper/[.14] px-1 py-[22px]">
                <span className="pt-1 font-body tabular-nums text-[13px] text-sky">{s.n}</span>
                <span className="flex flex-col gap-1.5">
                  <span className="font-body text-[clamp(20px,1.6vw,24px)] font-bold leading-tight text-white">{t(s.t)}</span>
                  <span className="text-base leading-[1.5] text-mist">{t(s.d)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div data-reveal="150" className="rounded-[32px] bg-paper p-[clamp(20px,3vw,44px)] pt-9 text-ink cmp:rounded-[28px] cmp:bg-white cmp:pt-[clamp(20px,3vw,44px)] cmp:shadow-[0_40px_80px_-40px_rgba(5,11,30,.8)]">
          <AskForm key={prefill.n} prefill={prefill} />
        </div>
      </div>
    </section>
  );
}
