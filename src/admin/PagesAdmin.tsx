/**
 * "עמודים": the site's own texts and pictures, page by page, and the legal pages.
 * Each page is one row in the "pages" collection; empty fields fall back to the site's defaults.
 */
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ExternalLink, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { PAGES, pageDefaults, type PageField } from "@/data/pages";
import { useAdmin } from "./context";
import { FieldInput } from "./fields";
import type { Field } from "./schema";
import { Badge, Btn, Card, inputCls } from "./ui";

const asField = (f: PageField): Field => {
  switch (f.type) {
    case "image":
      return { key: f.key, label: f.label, type: "image", folder: "images/pages", help: f.help };
    case "textarea":
      return { key: f.key, label: f.label, type: "textarea", wide: true, help: f.help };
    case "title":
      return { key: f.key, label: f.label, type: "text", wide: true, help: f.help ?? "מילה בין כוכביות (*מילה*) תופיע בצבע." };
    default:
      return { key: f.key, label: f.label, type: "text", wide: true, help: f.help };
  }
};

export function PagesList() {
  const { data } = useAdmin();
  const saved = new Set((data.pages ?? []).map((p) => p.id));
  return (
    <>
      <div className="mb-5">
        <h1 className="m-0 font-display text-[40px] font-normal leading-none">עמודים</h1>
        <p className="mb-0 mt-2 text-sm text-muted">הכותרות, הטקסטים והתמונות של כל עמוד באתר, ועמודי התקנון, הפרטיות והנגישות.</p>
      </div>
      <Card className="overflow-hidden">
        <ul className="m-0 list-none p-0">
          {PAGES.map((p) => (
            <li key={p.id} className="border-b border-ink/[.06] last:border-0">
              <Link to={`/admin/pages/${p.id}`} className="flex items-center gap-3 px-4 py-3.5 text-ink hover:bg-paper/70 hover:text-ink">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-bold">{p.label}</span>
                  <span className="text-[13px] text-muted" dir="ltr">
                    {p.path}
                  </span>
                </span>
                {saved.has(p.id) ? <Badge tone="blue">נערך</Badge> : <Badge>ברירת מחדל</Badge>}
                <ArrowLeft size={16} className="text-mist" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

export function PageEdit() {
  const { pid = "" } = useParams();
  const nav = useNavigate();
  const { data, store, refresh, toast } = useAdmin();
  const page = PAGES.find((p) => p.id === pid);
  const defaults = useMemo(() => pageDefaults(pid), [pid]);
  const saved = data.pages?.find((p) => p.id === pid);
  const [value, setValue] = useState<Record<string, unknown>>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dirty) setValue({ ...defaults, ...(saved ?? {}) });
  }, [defaults, saved, dirty]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!page) return <p>העמוד לא נמצא.</p>;
  if (!data.pages) return <p className="text-muted">טוען…</p>;

  const set = (k: string, v: unknown) => {
    setValue((x) => ({ ...x, [k]: v }));
    setDirty(true);
  };

  const save = async () => {
    setBusy(true);
    try {
      // Only what differs from the default is stored, so later default fixes still reach the site.
      const item: Record<string, unknown> = { id: page.id, pageLabel: page.label };
      for (const [k, v] of Object.entries(value)) if (k !== "id" && k !== "pageLabel" && v !== defaults[k] && v !== "" && v != null) item[k] = v;
      await store.save("pages", item as never);
      await refresh("pages");
      setDirty(false);
      toast("נשמר. השינוי יופיע באתר בטעינה הבאה.");
    } catch (e) {
      toast(e instanceof Error ? `השמירה נכשלה: ${e.message}` : "השמירה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  const resetField = (k: string) => set(k, defaults[k] ?? "");

  return (
    <div className="flex flex-col gap-5 pb-28">
      <div className="flex flex-wrap items-center gap-3">
        <Btn variant="quiet" onClick={() => nav("/admin/pages")} className="px-2.5">
          <ArrowRight size={16} /> חזרה
        </Btn>
        <h1 className="m-0 min-w-0 flex-1 truncate font-display text-[32px] font-normal leading-tight">{page.label}</h1>
        <a href={import.meta.env.BASE_URL.replace(/\/$/, "") + page.path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold">
          צפייה בעמוד <ExternalLink size={14} />
        </a>
      </div>
      {page.sections.map((s) => (
        <Card key={s.title} className="p-5 md:p-7">
          <h2 className="mb-5 mt-0 text-lg font-bold">{s.title}</h2>
          <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-2">
            {s.fields.map((f) => {
              const changed = (value[f.key] ?? "") !== (defaults[f.key] ?? "");
              const reset = changed && (
                <button type="button" onClick={() => resetField(f.key)} className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs font-bold text-blue hover:text-accent">
                  <RotateCcw size={12} /> חזרה לנוסח המקורי
                </button>
              );
              if (f.type === "longtext") {
                const id = `pf-${f.key}`;
                return (
                  <div key={f.key} className="flex flex-col gap-1.5 md:col-span-2">
                    <label htmlFor={id} className="text-[13px] font-bold">
                      {f.label}
                    </label>
                    <textarea id={id} value={String(value[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} rows={26} className={cn(inputCls, "h-auto resize-y py-3 font-normal leading-[1.7]")} />
                    {f.help && <p className="m-0 text-xs text-muted">{f.help}</p>}
                    {reset}
                  </div>
                );
              }
              const fld = asField(f);
              return (
                <div key={f.key} className={cn("flex flex-col gap-1", f.type !== "image" && "md:col-span-2")}>
                  <FieldInput f={fld} value={value[f.key]} onChange={(v) => set(f.key, v)} path={f.key} />
                  {reset}
                </div>
              );
            })}
          </div>
        </Card>
      ))}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/[.08] bg-white/95 backdrop-blur md:start-[260px]">
        <div className="mx-auto flex max-w-[980px] items-center gap-3 px-5 py-3">
          <Btn variant="primary" onClick={save} disabled={busy || !dirty} className="h-11 px-6">
            {busy ? "שומר…" : "שמירה"}
          </Btn>
          {dirty && <span className="text-xs text-muted">יש שינויים שלא נשמרו</span>}
        </div>
      </div>
    </div>
  );
}
