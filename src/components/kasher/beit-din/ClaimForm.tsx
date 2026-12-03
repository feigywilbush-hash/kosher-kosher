import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Paperclip, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CLAIM_GROUNDS, CONTACT, FEE } from "./data";

const input =
  "h-14 w-full rounded-[18px] border-[1.5px] border-ink/[.16] bg-white px-[18px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] placeholder:text-[#757575] hover:border-ink/40 focus:border-blue";
const MAX_FILES = 10;
const MAX_MB = 10;

function Field({ id, label, required, hint, className, children }: { id: string; label: string; required?: boolean; hint?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm font-bold">
        <span>
          {label}
          {required && <span className="text-accent"> *</span>}
        </span>
        {hint && <span className="font-normal text-muted">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

function Group({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 border-t-[1.5px] border-dashed border-ink/25 p-0 pt-6 cmp:col-span-2">
      <legend className="float-right mb-5 flex w-full items-baseline gap-3 p-0">
        <span className="font-body text-[13px] tabular-nums text-blue">{n}</span>
        <span className="text-[clamp(20px,1.6vw,24px)] font-bold leading-tight">{title}</span>
      </legend>
      <div className="clear-both grid grid-cols-1 gap-x-4 gap-y-5 cmp:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Select({ id, name, required, options, placeholder }: { id: string; name: string; required?: boolean; options: string[]; placeholder?: string }) {
  return (
    <span className="relative">
      <select id={id} name={name} required={required} defaultValue="" className={cn(input, "cursor-pointer appearance-none pe-10")}>
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2 text-sm">
        ▾
      </span>
    </span>
  );
}

function Files({ id }: { id: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [err, setErr] = useState("");

  const add = (list: FileList | null) => {
    if (!list) return;
    const big = Array.from(list).filter((f) => f.size > MAX_MB * 1024 * 1024);
    const ok = Array.from(list).filter((f) => f.size <= MAX_MB * 1024 * 1024);
    const next = [...files, ...ok].slice(0, MAX_FILES);
    setErr(big.length ? `${big.map((f) => f.name).join(", ")}: גדול מ-${MAX_MB}MB` : files.length + ok.length > MAX_FILES ? `אפשר לצרף עד ${MAX_FILES} קבצים` : "");
    setFiles(next);
    if (ref.current) ref.current.value = "";
  };

  return (
    <div className="flex flex-col gap-2 cmp:col-span-2">
      <span className="flex items-baseline justify-between gap-3 text-sm font-bold">
        <span id={`${id}-l`}>מסמכים</span>
        <span className="font-normal text-muted">PDF, תמונה או Word · עד {MAX_MB}MB לקובץ</span>
      </span>
      <label
        htmlFor={id}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add(e.dataTransfer.files);
        }}
        className="flex min-h-[96px] cursor-pointer items-center justify-center gap-3 rounded-[18px] border-[1.5px] border-dashed border-ink/25 bg-paper px-5 py-4 text-center text-[15px] text-muted transition-[border-color] duration-[250ms] hover:border-blue focus-within:border-blue"
      >
        <Paperclip size={20} strokeWidth={2} aria-hidden="true" className="flex-none text-blue" />
        <span>
          <span className="font-bold text-blue">בחירת קבצים</span> או גרירה לכאן: חוזים, קבלות, התכתבויות
        </span>
        <input
          ref={ref}
          id={id}
          name="documents"
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.heic,.doc,.docx"
          aria-labelledby={`${id}-l`}
          onChange={(e) => add(e.target.files)}
          className="sr-only"
        />
      </label>
      {err && (
        <p role="alert" className="m-0 text-sm text-accent">
          {err}
        </p>
      )}
      {files.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="inline-flex max-w-full items-center gap-1 rounded-full bg-paper py-1 pe-1 ps-3.5 text-sm">
              <span dir="auto" className="truncate">
                {f.name}
              </span>
              <button
                type="button"
                onClick={() => setFiles((l) => l.filter((_, j) => j !== i))}
                aria-label={`הסרת ${f.name}`}
                className="grid h-8 w-8 flex-none cursor-pointer place-items-center rounded-full border-none bg-transparent text-muted hover:bg-ink hover:text-white"
              >
                <X size={14} strokeWidth={2} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Form() {
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const [sent, setSent] = useState(false);
  const [desc, setDesc] = useState("");
  const [n, setN] = useState(0);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    // TODO: connect to the Beit Din backend (claim intake, document upload, review and fee payment).
    setSent(true);
  };

  if (sent)
    return (
      <div role="status" className="flex min-h-[520px] flex-col items-center justify-center text-center">
        <span aria-hidden="true" className="grid h-[132px] w-[132px] -rotate-[8deg] place-items-center rounded-full border-[2.5px] border-dashed border-blue">
          <span className="grid h-[104px] w-[104px] place-items-center rounded-full bg-blue font-display text-[34px] text-white">התקבל</span>
        </span>
        <h3 className="mb-0 mt-8 font-display text-[clamp(36px,3.4vw,52px)] font-normal leading-none">התביעה נשלחה לבדיקה</h3>
        <p className="mx-auto mb-0 mt-4 max-w-[420px] text-[17px] leading-[1.6] text-muted">
          רבני בית הדין יבדקו את התביעה והמסמכים ויחזרו אליכם במייל. אחרי האישור יישלח קישור לתשלום האגרה.
        </p>
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setDesc("");
            setN((x) => x + 1);
          }}
          className="mt-8 h-12 cursor-pointer rounded-full border-[1.5px] border-ink bg-transparent px-[22px] font-bold hover:bg-ink hover:text-white"
        >
          תביעה נוספת
        </button>
      </div>
    );

  return (
    <form key={n} onSubmit={submit} noValidate className="grid grid-cols-1 gap-x-4 gap-y-6 cmp:grid-cols-2">
      <div className="cmp:col-span-2">
        <h3 className="m-0 font-display text-[52px] font-normal leading-[.92] cmp:text-[clamp(32px,2.8vw,44px)] cmp:leading-none">טופס תביעה</h3>
        <p className="mb-0 mt-2 text-[15px] text-muted">
          שדות המסומנים ב-<span className="text-accent">*</span> הם שדות חובה
        </p>
      </div>

      <Group n="01" title="פרטי התובע">
        <Field id={id("cn")} label="שם מלא" required>
          <input id={id("cn")} name="claimant_name" required autoComplete="name" className={input} />
        </Field>
        <Field id={id("cp")} label="טלפון" required>
          <input id={id("cp")} name="claimant_phone" type="tel" required autoComplete="tel" dir="ltr" className={cn(input, "text-right")} />
        </Field>
        <Field id={id("ce")} label="אימייל" required>
          <input id={id("ce")} name="claimant_email" type="email" required autoComplete="email" dir="ltr" className={cn(input, "text-right")} />
        </Field>
        <Field id={id("ca")} label="עיר ומדינה">
          <input id={id("ca")} name="claimant_city" autoComplete="address-level2" className={input} />
        </Field>
      </Group>

      <Group n="02" title="פרטי הנתבע">
        <Field id={id("dn")} label="שם מלא או שם העסק" required>
          <input id={id("dn")} name="defendant_name" required autoComplete="off" className={input} />
        </Field>
        <Field id={id("dp")} label="טלפון">
          <input id={id("dp")} name="defendant_phone" type="tel" autoComplete="off" dir="ltr" className={cn(input, "text-right")} />
        </Field>
        <Field id={id("de")} label="אימייל">
          <input id={id("de")} name="defendant_email" type="email" autoComplete="off" dir="ltr" className={cn(input, "text-right")} />
        </Field>
        <Field id={id("da")} label="כתובת">
          <input id={id("da")} name="defendant_address" autoComplete="off" className={input} />
        </Field>
      </Group>

      <Group n="03" title="התביעה">
        <Field id={id("g")} label="עילת התביעה" required>
          <Select id={id("g")} name="grounds" required options={CLAIM_GROUNDS} placeholder="בחירת עילה" />
        </Field>
        <Field id={id("amt")} label="סכום התביעה" required>
          <span className="flex gap-2">
            <input
              id={id("amt")}
              name="amount"
              required
              inputMode="decimal"
              pattern="[0-9.,\s]+"
              dir="ltr"
              placeholder="0"
              className={cn(input, "min-w-0 flex-1 text-right tabular-nums")}
            />
            <label htmlFor={id("cur")} className="sr-only">
              מטבע
            </label>
            <span className="relative w-[96px] flex-none">
              <select id={id("cur")} name="currency" defaultValue="€" className={cn(input, "cursor-pointer appearance-none pe-9")}>
                <option>€</option>
                <option>$</option>
                <option>₪</option>
                <option>£</option>
              </select>
              <span aria-hidden="true" className="pointer-events-none absolute left-[16px] top-1/2 -translate-y-1/2 text-sm">
                ▾
              </span>
            </span>
          </span>
        </Field>
        <Field id={id("d")} label="תיאור מפורט" required hint={`${desc.length}/3000`} className="cmp:col-span-2">
          <textarea
            id={id("d")}
            name="description"
            required
            maxLength={3000}
            rows={7}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="מה קרה, מתי, מה סוכם בין הצדדים ומה אתם מבקשים מבית הדין"
            className={cn(input, "h-auto min-h-[188px] resize-y py-4 leading-[1.6]")}
          />
        </Field>
        <Files id={id("f")} />
      </Group>

      <label className="flex cursor-pointer items-start gap-3 border-t-[1.5px] border-dashed border-ink/25 pt-6 text-[15px] leading-[1.5] cmp:col-span-2">
        <input type="checkbox" name="agreement" required className="mt-0.5 h-5 w-5 flex-none cursor-pointer accent-[hsl(var(--blue))]" />
        <span>
          קראתי את{" "}
          <a href="#agreement" className="text-blue underline underline-offset-4 hover:text-accent">
            הסכם הבוררות
          </a>{" "}
          ואני מקבל/ת את סמכות בית הדין לדון ולפסוק בעניין. <span className="text-accent">*</span>
        </span>
      </label>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1 cmp:col-span-2">
        <p className="m-0 max-w-[320px] text-[13px] leading-[1.5] text-muted">
          אין תשלום עכשיו. אגרת בית הדין (<span dir="ltr">{FEE}</span>) נגבית רק אחרי שהתביעה אושרה.
        </p>
        <button type="submit" className="inline-flex h-14 cursor-pointer items-center gap-2.5 rounded-full border-none bg-accent px-[30px] text-base font-normal text-white hover:bg-accent-hover">
          שליחת התביעה לבדיקה <span aria-hidden="true">←</span>
        </button>
      </div>
    </form>
  );
}

export function ClaimForm() {
  return (
    <section
      id="claim"
      data-screen-label="Submit a claim"
      className="mx-[2.5vw] mt-6 scroll-mt-[90px] text-paper cmp:rounded-[32px] cmp:bg-navy cmp:px-[clamp(20px,4.6vw,80px)] cmp:py-[clamp(36px,5.4vw,88px)]"
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-start gap-6 cmp:gap-[clamp(32px,5vw,88px)]">
        <div data-reveal="0" className="flex flex-col rounded-[32px] bg-navy px-5 py-9 cmp:rounded-none cmp:bg-transparent cmp:p-0 dsk:sticky dsk:top-28">
          <h2 className="m-0 font-display text-[clamp(52px,7.4vw,128px)] font-normal leading-[.92] [text-wrap:balance]">
            הגשת <span className="text-sky">תביעה</span>
          </h2>
          <div className="mt-6 max-w-[480px] text-[clamp(17px,1.3vw,20px)] leading-[1.65] text-mist [text-wrap:pretty]">
            <p className="m-0">ממלאים את הטופס ומצרפים מסמכים. רבני בית הדין בודקים את התביעה ויחזרו אליכם עם אישור או בקשה להשלמות.</p>
          </div>

          <dl className="m-0 mt-[clamp(32px,3.6vw,56px)] border-t border-paper/[.18] p-0">
            {CONTACT.map((c) => (
              <div key={c.k} className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-3.5 border-b border-paper/[.14] px-1 py-[18px]">
                <dt className="text-[13px] text-sky">{c.k}</dt>
                <dd className="m-0 text-[clamp(17px,1.3vw,20px)] text-white">
                  {c.href ? (
                    <a href={c.href} dir={c.ltr ? "ltr" : undefined} className="break-all text-white hover:text-sky">
                      {c.v}
                    </a>
                  ) : (
                    <span dir={c.ltr ? "ltr" : undefined}>{c.v}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <a
            href="#my-claims"
            className="mt-8 flex h-[54px] w-fit items-center gap-3 rounded-full bg-sky pe-2 ps-[22px] text-base text-ink transition-colors duration-[250ms] hover:bg-white hover:text-ink"
          >
            מעקב אחרי תביעה שהוגשה
            <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-ink/10 text-xl">
              ←
            </span>
          </a>
        </div>

        <div data-reveal="150" className="rounded-[32px] bg-paper p-[clamp(20px,3vw,44px)] pt-9 text-ink cmp:rounded-[28px] cmp:bg-white cmp:pt-[clamp(20px,3vw,44px)] cmp:shadow-[0_40px_80px_-40px_rgba(5,11,30,.8)]">
          <Form />
        </div>
      </div>
    </section>
  );
}
