import { sendRequest, SEND_ERROR } from "@/lib/send-request";
import { Consent } from "../Consent";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { ImagePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRODUCT_CATEGORIES } from "@/data/products";
import { t, tf } from "@/i18n";

const COUNTRY_OPTS = ["תאילנד", "קפריסין", "יוון", "הונגריה", "בריטניה", "אוקראינה", "דובאי", "אחר"];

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

function Select({ id, name, options, placeholder, required, defaultValue = "" }: { id: string; name: string; options: readonly string[]; placeholder: string; required?: boolean; defaultValue?: string }) {
  return (
    <span className="relative">
      <select id={id} name={name} required={required} defaultValue={defaultValue} className={cn(input, "cursor-pointer appearance-none pe-10 invalid:text-[#757575]")}>
        <option value="" disabled>
          {t(placeholder)}
        </option>
        {options.map((o) => (
          <option key={o} className="text-ink">
            {t(o)}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute end-[18px] top-1/2 -translate-y-1/2 text-sm">
        ▾
      </span>
    </span>
  );
}

/**
 * "Send a product for kashrut check" form. Used twice on the products page:
 * at the bottom of the page, and inline when a search or filter finds nothing
 * (then it arrives pre-filled with what the visitor searched for).
 */
export function SubmitProductForm({ compact = false, initialQuery = "", initialCountry = "" }: { compact?: boolean; initialQuery?: string; initialCountry?: string }) {
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [files, setFiles] = useState(0);
  const isBarcode = /^\d{6,}$/.test(initialQuery.trim());

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    setErr("");
    setSending(true);
    try {
      await sendRequest("product", e.currentTarget, "contact");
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
      <div role="status" className={cn("flex flex-col items-center justify-center text-center", compact ? "min-h-[360px]" : "min-h-[520px]")}>
        <span aria-hidden="true" className="grid h-[132px] w-[132px] -rotate-[8deg] place-items-center rounded-full border-[2.5px] border-dashed border-blue">
          <span className="grid h-[104px] w-[104px] place-items-center rounded-full bg-blue font-display text-[34px] text-white">{t("התקבל")}</span>
        </span>
        <h3 className="mb-0 mt-8 font-display text-[clamp(36px,3.4vw,52px)] font-normal leading-none">{t("תודה, המוצר נשלח לבדיקה")}</h3>
        <p className="mx-auto mb-0 mt-4 max-w-[380px] text-[17px] leading-[1.6] text-muted">{t("רבני הוועד יבדקו את המוצר ויחזרו אליכם עם תשובה בטלפון או באימייל שהשארתם.")}</p>
        <button type="button" onClick={() => {
            setSent(false);
            setFiles(0);
          }} className="mt-8 h-12 cursor-pointer rounded-full border-[1.5px] border-ink bg-transparent px-[22px] font-bold hover:bg-ink hover:text-white">
          {t("שליחת מוצר נוסף")}
        </button>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-x-4 gap-y-5 cmp:grid-cols-2">
      {!compact && (
        <div className="cmp:col-span-2">
          <h3 className="m-0 font-display text-[52px] font-normal leading-[.92] cmp:text-[clamp(32px,2.8vw,44px)] cmp:leading-none">{t("שליחת מוצר לבדיקה")}</h3>
          <p className="mb-0 mt-2 text-[15px] text-muted">
            {t("שדות המסומנים ב-")}<span className="text-accent">*</span> {t("הם שדות חובה")}
          </p>
        </div>
      )}

      <Field id={id("name")} label={t("שם המוצר")} required>
        <input id={id("name")} name="name" required defaultValue={isBarcode ? "" : initialQuery} className={input} />
      </Field>
      <Field id={id("brand")} label={t("מותג / יצרן")}>
        <input id={id("brand")} name="brand" className={input} />
      </Field>
      <Field id={id("barcode")} label={t("ברקוד")}>
        <input id={id("barcode")} name="barcode" inputMode="numeric" dir="ltr" defaultValue={isBarcode ? initialQuery.trim() : ""} placeholder={t("המספר שמתחת לפסים")} className={cn(input, "text-right font-body tabular-nums")} />
      </Field>
      <Field id={id("country")} label={t("מדינה")} required>
        <Select id={id("country")} name="country" options={COUNTRY_OPTS} placeholder={t("בחירת מדינה")} required defaultValue={COUNTRY_OPTS.includes(initialCountry) ? initialCountry : ""} />
      </Field>
      <Field id={id("category")} label={t("סוג המוצר")}>
        <Select id={id("category")} name="category" options={[...PRODUCT_CATEGORIES, "אחר"]} placeholder={t("בחירת סוג")} />
      </Field>
      <Field id={id("photo")} label={t("תמונה של האריזה והרכיבים")}>
        <label htmlFor={id("photo")} className={cn(input, "flex cursor-pointer items-center justify-between gap-3 focus-within:border-blue")}>
          <span className={cn("truncate", files ? "text-ink" : "text-[#757575]")}>{files ? tf("{a} תמונות נבחרו", { a: t(files) }) : t("בחירת תמונות")}</span>
          <ImagePlus size={20} strokeWidth={1.8} aria-hidden="true" className="flex-none text-muted" />
          <input id={id("photo")} name="photo" type="file" accept="image/*" multiple onChange={(e) => setFiles(e.target.files?.length ?? 0)} className="sr-only" />
        </label>
      </Field>

      <div className="my-1 border-t-[1.5px] border-dashed border-ink/25 cmp:col-span-2" />

      <Field id={id("contact")} label={t("שם הפונה")} required>
        <input id={id("contact")} name="contact" required autoComplete="name" className={input} />
      </Field>
      <Field id={id("phone")} label={t("טלפון / וואטסאפ")} required>
        <input id={id("phone")} name="phone" type="tel" required autoComplete="tel" dir="ltr" className={cn(input, "text-right")} />
      </Field>
      <Field id={id("email")} label={t("אימייל")}>
        <input id={id("email")} name="email" type="email" autoComplete="email" dir="ltr" className={cn(input, "text-right")} />
      </Field>
      <Field id={id("notes")} label={t("הערות")}>
        <input id={id("notes")} name="notes" placeholder={t("איפה קניתם, סמל כשרות על האריזה…")} className={input} />
      </Field>

      <Consent />
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 cmp:col-span-2">
        <p className="m-0 max-w-[300px] text-[13px] leading-[1.5] text-muted">{t("הפרטים ישמשו רק לבדיקת המוצר ולחזרה אליכם.")}</p>
        {err && <p role="alert" className="m-0 basis-full text-sm font-bold text-accent">{t(err)}</p>}
        <button type="submit" disabled={sending} className="disabled:opacity-60 inline-flex h-14 cursor-pointer items-center gap-2.5 rounded-full border-none bg-accent px-[30px] text-base font-normal text-white hover:bg-accent-hover">
          {t("שליחה לבדיקה")} <span aria-hidden="true">{t("←")}</span>
        </button>
      </div>
    </form>
  );
}
