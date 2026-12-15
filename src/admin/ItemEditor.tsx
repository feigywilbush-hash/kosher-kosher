import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { getPath, type Collection, type Field } from "./schema";
import { newId, type Item } from "./store";
import { DESTINATIONS } from "@/data/destinations";
import { useAdmin } from "./context";
import { FieldGrid } from "./fields";
import { Btn, Card } from "./ui";

/** Checks required fields, including inside lists. Returns { dotted path: message }. */
function validate(fields: Field[], v: Record<string, unknown>, path = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) {
    const full = path ? `${path}.${f.key}` : f.key;
    const val = getPath(v, f.key);
    if ("required" in f && f.required && (val == null || String(val).trim() === "")) out[full] = "שדה חובה";
    if (f.type === "url" && typeof val === "string" && val && !/^https?:\/\//.test(val)) out[full] = "קישור צריך להתחיל ב-https://";
    if (f.type === "email" && typeof val === "string" && val.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())) out[full] = "כתובת מייל לא תקינה";
    if (f.type === "list" && Array.isArray(val)) val.forEach((x, i) => Object.assign(out, validate(f.fields, x as Record<string, unknown>, `${full}.${i}`)));
  }
  if (path === "" && Array.isArray(v.barcodes) && (v.barcodes as string[]).some((b) => !/^\d+$/.test(b))) out.barcodes = "ברקוד מכיל ספרות בלבד";
  return out;
}

/** Drops empty strings and empty optional values so the saved item stays clean. */
function clean(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) {
      const c = clean(x);
      if (c === undefined || c === "") continue;
      out[k] = c;
    }
    return out;
  }
  return v;
}

export function ItemEditor({
  col,
  id,
  prefill,
  onDone,
  saveLabel = "שמירה",
  intro,
}: {
  col: Collection;
  /** Existing item's id, or undefined for a new one. */
  id?: string;
  prefill?: Record<string, unknown>;
  onDone: (saved?: Item) => void;
  saveLabel?: string;
  intro?: React.ReactNode;
}) {
  const { data, store, refresh, toast } = useAdmin();
  const existing = useMemo(() => (id ? data[col.id]?.find((x) => x.id === id) : undefined), [data, col.id, id]);
  const [value, setValue] = useState<Record<string, unknown>>(() => existing ?? { ...col.blank(), ...Object.fromEntries(Object.entries(prefill ?? {}).filter(([, x]) => x !== undefined && x !== "")) });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    if (existing && !dirty) setValue(existing);
  }, [existing, dirty]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (id && !existing) return <p className="text-muted">{data[col.id] ? "הפריט לא נמצא. אולי נמחק." : "טוען…"}</p>;

  const set = (v: Record<string, unknown>) => {
    setValue(v);
    setDirty(true);
  };

  const save = async () => {
    const fields = col.sections.flatMap((s) => s.fields);
    const errs = validate(fields, value);
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast("יש שדות שצריך להשלים");
      document.querySelector("[data-admin-form] .text-accent")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    try {
      const item = { ...(clean(value) as Record<string, unknown>), id: (value.id as string) || newId() } as Item;
      // The site filters by country code; keep it in step with the chosen country.
      if (col.id === "mashgichim" && typeof item.email === "string") item.email = item.email.trim().toLowerCase();
      if ((col.id === "restaurants" || col.id === "hotels") && item.country) {
        const d = DESTINATIONS.find((x) => x.name === item.country);
        if (d) item.countryCode = d.code;
      }
      await store.save(col.id, item);
      await refresh(col.id);
      setDirty(false);
      toast("נשמר");
      onDone(item);
    } catch (e) {
      toast(e instanceof Error ? `השמירה נכשלה: ${e.message}` : "השמירה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await store.remove(col.id, id);
      await refresh(col.id);
      setDirty(false);
      toast("נמחק");
      onDone();
    } catch (e) {
      toast(e instanceof Error ? `המחיקה נכשלה: ${e.message}` : "המחיקה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  const leave = () => {
    if (dirty && !window.confirm("יש שינויים שלא נשמרו. לצאת בלי לשמור?")) return;
    onDone();
  };

  const title = String(getPath(value, col.titleKey) ?? "") || (id ? "" : `${col.single} חדש`);

  return (
    <div data-admin-form className="flex flex-col gap-5 pb-28">
      <div className="flex flex-wrap items-center gap-3">
        <Btn variant="quiet" onClick={leave} className="px-2.5">
          <ArrowRight size={16} /> חזרה
        </Btn>
        <h1 className="m-0 min-w-0 flex-1 truncate font-display text-[32px] font-normal leading-tight">{title}</h1>
      </div>
      {intro}
      {col.sections.map((s) => (
        <Card key={s.title} className="p-5 md:p-7">
          <h2 className="mb-5 mt-0 text-lg font-bold">{s.title}</h2>
          <FieldGrid fields={s.fields} value={value} onChange={set} errors={errors} />
        </Card>
      ))}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/[.08] bg-white/95 backdrop-blur md:start-[260px]">
        <div className="mx-auto flex max-w-[980px] items-center gap-3 px-5 py-3">
          <Btn variant="primary" onClick={save} disabled={busy} className="h-11 px-6">
            {busy ? "שומר…" : saveLabel}
          </Btn>
          <Btn onClick={leave} disabled={busy}>
            ביטול
          </Btn>
          {dirty && <span className="text-xs text-muted">יש שינויים שלא נשמרו</span>}
          <span className="flex-1" />
          {id &&
            (confirmDel ? (
              <span className="flex items-center gap-2">
                <span className="text-sm font-bold text-accent">למחוק לצמיתות?</span>
                <Btn variant="danger" onClick={remove} disabled={busy}>
                  כן, למחוק
                </Btn>
                <Btn variant="quiet" onClick={() => setConfirmDel(false)}>
                  לא
                </Btn>
              </span>
            ) : (
              <Btn variant="danger" onClick={() => setConfirmDel(true)}>
                <Trash2 size={15} /> מחיקה
              </Btn>
            ))}
        </div>
      </div>
    </div>
  );
}
