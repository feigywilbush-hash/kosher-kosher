import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { FileText, ImagePlus, Plus, Trash2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getPath, setPath, type Field } from "./schema";
import { useAdmin } from "./context";
import { Btn, inputCls, mediaSrc } from "./ui";

type Obj = Record<string, unknown>;

export const isWide = (f: Field) => ("wide" in f && f.wide) || f.type === "list" || f.type === "images";

function Wrap({ id, f, children, error }: { id: string; f: Field; children: ReactNode; error?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", isWide(f) && "md:col-span-2")}>
      {f.type !== "bool" && (
        <label htmlFor={id} className="text-[13px] font-bold text-ink">
          {f.label}
          {"required" in f && f.required && <span className="text-accent"> *</span>}
        </label>
      )}
      {children}
      {error ? <span className="text-xs font-bold text-accent">{error}</span> : f.help && <span className="text-xs text-muted">{f.help}</span>}
    </div>
  );
}

function Tags({ id, value, onChange }: { id: string; value: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const parts = draft.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length) onChange([...value, ...parts.filter((p) => !value.includes(p))]);
    setDraft("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add();
    } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
  };
  return (
    <div className={cn(inputCls, "flex h-auto min-h-11 flex-wrap items-center gap-1.5 py-1.5")}>
      {value.map((t) => (
        <span key={t} className="inline-flex h-7 items-center gap-1 rounded-full bg-paper ps-3 pe-1.5 text-[13px]">
          {t}
          <button type="button" aria-label={`הסרת ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="grid h-5 w-5 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-ink/10">
            <X size={12} />
          </button>
        </span>
      ))}
      <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} onBlur={add} placeholder={value.length ? "" : "מקלידים ולוחצים Enter"} className="h-7 min-w-[120px] flex-1 border-0 bg-transparent text-[15px] outline-none" />
    </div>
  );
}

function FilePick({ id, accept, folder, multiple, onFiles, children }: { id: string; accept: string; folder: string; multiple?: boolean; onFiles: (urls: string[]) => void; children: ReactNode }) {
  const { store } = useAdmin();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setErr("");
    try {
      const big = [...files].find((f) => f.size > 15 * 1024 * 1024);
      if (big) throw new Error(`הקובץ ${big.name} גדול מ-15MB`);
      onFiles(await Promise.all([...files].map((f) => store.upload(f, folder))));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "ההעלאה נכשלה");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };
  return (
    <>
      <input ref={ref} id={id} type="file" accept={accept} multiple={multiple} className="sr-only" onChange={(e) => pick(e.target.files)} />
      <Btn onClick={() => ref.current?.click()} disabled={busy}>
        {busy ? "מעלה…" : children}
      </Btn>
      {err && <span className="text-xs font-bold text-accent">{err}</span>}
    </>
  );
}

function ImageField({ id, f, value, onChange }: { id: string; f: Extract<Field, { type: "image" | "pdf" }>; value: string; onChange: (v: string) => void }) {
  // Uploads finish later; by then the form may have changed, so call the latest handler.
  const latest = useRef(onChange);
  latest.current = onChange;
  const pdf = f.type === "pdf";
  return (
    <div className="flex items-center gap-3">
      {value ? (
        pdf ? (
          <a href={mediaSrc(value)} target="_blank" rel="noreferrer" className="inline-flex h-16 w-16 items-center justify-center rounded-xl bg-paper text-blue" title="פתיחת הקובץ">
            <FileText size={26} />
          </a>
        ) : (
          <a href={mediaSrc(value)} target="_blank" rel="noreferrer" title="פתיחה בגודל מלא">
            <img src={mediaSrc(value)} alt="" className="h-16 w-16 rounded-xl bg-paper object-cover" />
          </a>
        )
      ) : (
        <span className="grid h-16 w-16 place-items-center rounded-xl border-[1.5px] border-dashed border-ink/20 text-mist">{pdf ? <FileText size={22} /> : <ImagePlus size={22} />}</span>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <FilePick id={id} accept={pdf ? "application/pdf" : "image/*"} folder={f.folder} onFiles={(u) => latest.current(u[0])}>
          <Upload size={15} /> {value ? "החלפה" : "העלאה"}
        </FilePick>
        {value && (
          <Btn variant="quiet" onClick={() => onChange("")}>
            הסרה
          </Btn>
        )}
      </div>
    </div>
  );
}

function ImagesField({ id, f, value, onChange }: { id: string; f: Extract<Field, { type: "images" }>; value: string[]; onChange: (v: string[]) => void }) {
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };
  return (
    <div className="flex flex-wrap items-center gap-3">
      {value.map((v, i) => (
        <span key={v.slice(0, 64) + i} className="relative">
          <img src={mediaSrc(v)} alt="" className="h-20 w-20 rounded-xl bg-paper object-cover" />
          <button type="button" aria-label="הסרת התמונה" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute -end-2 -top-2 grid h-6 w-6 cursor-pointer place-items-center rounded-full border-0 bg-ink text-white">
            <X size={13} />
          </button>
        </span>
      ))}
      <FilePick id={id} accept="image/*" multiple folder={f.folder} onFiles={(u) => latest.current.onChange([...latest.current.value, ...u])}>
        <ImagePlus size={15} /> הוספת תמונות
      </FilePick>
    </div>
  );
}

function RefField({ id, f, value, onChange }: { id: string; f: Extract<Field, { type: "ref" }>; value: string; onChange: (v: string) => void }) {
  const { titles } = useAdmin();
  const list = titles(f.collection);
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, "cursor-pointer")}>
      <option value="">ללא</option>
      {value && !list.includes(value) && <option value={value}>{value}</option>}
      {list.map((t) => (
        <option key={t} value={t}>
          {t}
        </option>
      ))}
    </select>
  );
}

function ListField({ f, value, onChange, errors, path }: { f: Extract<Field, { type: "list" }>; value: Obj[]; onChange: (v: Obj[]) => void; errors: Record<string, string>; path: string }) {
  const move = (i: number, d: number) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-3">
      {value.map((item, i) => (
        <div key={i} className="rounded-2xl border border-ink/[.08] bg-paper/60 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-bold text-muted">
              {f.itemLabel} {i + 1}
            </span>
            <span className="flex gap-1">
              <Btn variant="quiet" className="h-8 px-2.5" disabled={i === 0} onClick={() => move(i, -1)} aria-label="הזזה למעלה">↑</Btn>
              <Btn variant="quiet" className="h-8 px-2.5" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="הזזה למטה">↓</Btn>
              <Btn variant="quiet" className="h-8 px-2.5 hover:text-accent" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`מחיקת ${f.itemLabel}`}>
                <Trash2 size={15} />
              </Btn>
            </span>
          </div>
          <FieldGrid fields={f.fields} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} errors={errors} path={`${path}.${i}`} />
        </div>
      ))}
      <div>
        <Btn onClick={() => onChange([{}, ...value])}>
          <Plus size={15} /> הוספת {f.itemLabel}
        </Btn>
      </div>
    </div>
  );
}

export function FieldInput({ f, value, onChange, error, path }: { f: Field; value: unknown; onChange: (v: unknown) => void; error?: string; path: string; errors?: Record<string, string> }) {
  const id = useId();
  const str = value == null ? "" : String(value);
  let control: ReactNode;
  switch (f.type) {
    case "textarea":
      control = <textarea id={id} value={str} onChange={(e) => onChange(e.target.value)} rows={str.length > 300 ? 8 : 4} className={cn(inputCls, "h-auto resize-y py-2.5 leading-[1.6]")} />;
      break;
    case "number":
      control = <input id={id} type="number" min={f.min} max={f.max} step={f.step} value={str} onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))} className={cn(inputCls, "max-w-[160px]")} />;
      break;
    case "select":
      control = (
        <select id={id} value={str} onChange={(e) => onChange(e.target.value || undefined)} className={cn(inputCls, "cursor-pointer")}>
          {(f.allowEmpty || !f.options.some((o) => o.value === str)) && <option value="">בחירה…</option>}
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case "bool":
      control = (
        <label htmlFor={id} className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <input id={id} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 cursor-pointer accent-[hsl(var(--blue))]" />
          {f.label}
        </label>
      );
      break;
    case "tags":
      control = <Tags id={id} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} />;
      break;
    case "image":
    case "pdf":
      control = <ImageField id={id} f={f} value={str} onChange={onChange} />;
      break;
    case "images":
      control = <ImagesField id={id} f={f} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} />;
      break;
    case "ref":
      control = <RefField id={id} f={f} value={str} onChange={onChange} />;
      break;
    case "list":
      return null; // rendered by FieldGrid
    default:
      control = (
        <input
          id={id}
          type={f.type === "date" ? "date" : f.type === "url" ? "url" : f.type === "tel" ? "tel" : f.type === "email" ? "email" : "text"}
          dir={f.type === "url" || f.type === "tel" || f.type === "email" ? "ltr" : undefined}
          value={str}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputCls, (f.type === "url" || f.type === "tel" || f.type === "email") && "text-right")}
        />
      );
  }
  return (
    <Wrap id={id} f={f} error={error}>
      {control}
    </Wrap>
  );
}

export function FieldGrid({ fields, value, onChange, errors, path = "" }: { fields: Field[]; value: Obj; onChange: (v: Obj) => void; errors: Record<string, string>; path?: string }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
      {fields.map((f) => {
        const full = path ? `${path}.${f.key}` : f.key;
        if (f.type === "list") {
          const raw = getPath(value, f.key);
          return (
            <div key={f.key} className="md:col-span-2">
              {f.help && <p className="mb-3 mt-0 text-xs text-muted">{f.help}</p>}
              <ListField f={f} value={Array.isArray(raw) ? (raw as Obj[]) : []} onChange={(v) => onChange(setPath(value, f.key, v))} errors={errors} path={full} />
            </div>
          );
        }
        return <FieldInput key={f.key} f={f} value={getPath(value, f.key)} onChange={(v) => onChange(setPath(value, f.key, v))} error={errors[full]} path={full} />;
      })}
    </div>
  );
}
