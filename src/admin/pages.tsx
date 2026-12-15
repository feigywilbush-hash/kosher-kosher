import { useMemo, useState, useEffect } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Inbox, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { byId, COLLECTIONS, getPath, labelOf, type Collection, type CollectionId } from "./schema";
import { seed, titleOf } from "./store";
import { useAdmin } from "./context";
import { ItemEditor } from "./ItemEditor";
import { KINDS, STATUS_LABEL, type RequestStatus, type SiteRequest } from "./requests";
import { Badge, Btn, Card, fmtDate, inputCls, mediaSrc, Thumb } from "./ui";

const fieldOf = (c: Collection, key: string) => c.sections.flatMap((s) => s.fields).find((f) => f.key === key);

/* ───────────── Content list ───────────── */

/** The values of one field on an item, as strings (arrays give several; yes/no fields give "כן"/"לא"). */
function filterValues(col: Collection, key: string, x: Record<string, unknown>): string[] {
  const f = fieldOf(col, key);
  const v = getPath(x, key);
  if (f?.type === "bool") return [v ? "כן" : "לא"];
  if (Array.isArray(v)) return v.map(String).filter(Boolean);
  return v == null || v === "" ? [] : [String(v)];
}

export function CollectionPage() {
  const { cid = "" } = useParams();
  const col = byId(cid);
  const { data } = useAdmin();
  const nav = useNavigate();
  // Search, filters and sort live in the address, so "back" from an item returns to the same view.
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const sort = params.get("sort") ?? "";
  const active = Object.fromEntries([...params.entries()].filter(([k]) => k.startsWith("f.")).map(([k, v]) => [k.slice(2), v]));
  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const items = data[col?.id as CollectionId];

  // Each filter's choices, with how many items have them.
  const filters = useMemo(() => {
    if (!col || !items) return [];
    return (col.filters ?? [])
      .map((key) => {
        const f = fieldOf(col, key);
        const counts = new Map<string, number>();
        // Count within the other active filters, so e.g. the cities follow the chosen country.
        items
          .filter((x) => Object.entries(active).every(([k, v]) => k === key || filterValues(col, k, x).includes(v)))
          .forEach((x) => filterValues(col, key, x).forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1)));
        const options = [...counts.entries()]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "he"))
          .map(([value, n]) => ({ value, n, label: f && f.type === "select" ? labelOf(f, value) : value }));
        return { key, label: f?.label ?? key, options };
      })
      .filter((f) => f.options.length > 1 || active[f.key]);
  }, [col, items, active]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    if (!col) return [];
    const t = q.trim().toLowerCase();
    const list = (items ?? []).filter(
      (x) =>
        Object.entries(active).every(([k, v]) => filterValues(col, k, x).includes(v)) &&
        (!t || JSON.stringify(x).toLowerCase().includes(t)),
    );
    if (sort === "az") return [...list].sort((a, b) => titleOf(col.id, a).localeCompare(titleOf(col.id, b), "he"));
    return list;
  }, [col, items, q, sort, active]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!col) return <p>אין סוג תוכן כזה.</p>;
  const anyFilter = Object.keys(active).length > 0 || !!q;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-[40px] font-normal leading-none">{col.label}</h1>
          <p className="mb-0 mt-2 text-sm text-muted">
            {!items ? "טוען…" : anyFilter ? `מוצגים ${shown.length} מתוך ${items.length}` : `${items.length} פריטים`}
          </p>
        </div>
        <Btn variant="primary" className="h-11 px-5" onClick={() => nav(`/admin/c/${col.id}/new`)}>
          <Plus size={16} /> הוספת {col.single}
        </Btn>
      </div>

      <Card className="flex flex-col gap-3 p-3">
        <div className="flex flex-wrap gap-3">
          <label className="relative min-w-[240px] flex-1">
            <span className="sr-only">חיפוש</span>
            <Search size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setParam("q", e.target.value)} placeholder="חיפוש בכל השדות" className={cn(inputCls, "ps-10")} />
          </label>
          <label>
            <span className="sr-only">מיון</span>
            <select value={sort} onChange={(e) => setParam("sort", e.target.value)} className={cn(inputCls, "w-auto cursor-pointer")}>
              <option value="">הסדר באתר</option>
              <option value="az">לפי שם (א-ת)</option>
            </select>
          </label>
        </div>
        {filters.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((f) => {
              const on = active[f.key];
              return (
                <label key={f.key} className={cn("relative inline-flex h-10 items-center rounded-full border-[1.5px] ps-4 pe-9 text-sm transition-colors", on ? "border-blue bg-blue text-white" : "border-ink/[.14] bg-white text-ink hover:border-ink/35")}>
                  <span className={cn("whitespace-nowrap", on ? "font-bold" : "text-muted")}>{f.label}:</span>
                  <select
                    value={on ?? ""}
                    onChange={(e) => setParam(`f.${f.key}`, e.target.value)}
                    className={cn("max-w-[200px] cursor-pointer appearance-none truncate border-0 bg-transparent ps-1.5 text-sm outline-none", on ? "font-bold text-white" : "text-ink")}
                  >
                    <option value="" className="text-ink">הכל</option>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value} className="text-ink">
                        {o.label} ({o.n})
                      </option>
                    ))}
                  </select>
                  <span aria-hidden="true" className="pointer-events-none absolute end-3.5 text-xs">▾</span>
                </label>
              );
            })}
            {anyFilter && (
              <Btn variant="quiet" onClick={() => setParams(new URLSearchParams(sort ? { sort } : {}), { replace: true })}>
                ניקוי הסינון
              </Btn>
            )}
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        {items && !shown.length && <p className="m-0 p-8 text-center text-muted">{items.length ? "אין פריטים שמתאימים לסינון" : `עוד אין כאן ${col.label}. לחצו על "הוספת ${col.single}".`}</p>}
        <ul className="m-0 list-none p-0">
          {shown.map((x) => {
            const sub = col.subKeys
              .map((k) => {
                const v = getPath(x, k);
                const f = fieldOf(col, k);
                if (f?.type === "bool") return v ? f.label : "";
                if (Array.isArray(v)) return v.join(", ");
                return f ? labelOf(f, v) : String(v ?? "");
              })
              .filter(Boolean);
            return (
              <li key={x.id} className="border-b border-ink/[.06] last:border-0">
                <Link to={`/admin/c/${col.id}/${encodeURIComponent(x.id)}`} className="flex items-center gap-3.5 px-4 py-3 text-ink hover:bg-paper/70 hover:text-ink">
                  {col.thumbKey && <Thumb src={getPath(x, col.thumbKey)} />}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[15px] font-bold">{titleOf(col.id, x) || "(ללא שם)"}</span>
                    {sub.length > 0 && <span className="truncate text-[13px] text-muted">{sub.join(" · ")}</span>}
                  </span>
                  {x.pending === true && <Badge tone="amber">ממתין לרב</Badge>}
                  {x.status === "בבדיקה" && <Badge tone="amber">בבדיקה</Badge>}
                  {x.active === false && <Badge>לא פעיל</Badge>}
                  {x.president === true && <Badge tone="blue">נשיא</Badge>}
                  <ArrowLeft size={16} className="text-mist" />
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

export function EditPage() {
  const { cid = "", iid = "" } = useParams();
  const col = byId(cid);
  const nav = useNavigate();
  if (!col) return <p>אין סוג תוכן כזה.</p>;
  // Back to the list as it was (search and filters are in its address).
  const back = () => (window.history.state?.idx > 0 ? nav(-1) : nav(`/admin/c/${col.id}`));
  return <ItemEditor key={iid} col={col} id={iid === "new" ? undefined : decodeURIComponent(iid)} onDone={back} />;
}

/* ───────────── Requests ───────────── */

const STATUS_TONE: Record<RequestStatus, "blue" | "green" | "red" | "grey"> = { new: "blue", approved: "green", rejected: "red", handled: "grey" };
const reqTitle = (r: SiteRequest) => r.data.name || r.data.question || r.data.restaurant || r.data.topic || KINDS[r.kind]?.label || r.kind;

export function RequestsPage() {
  const { requests } = useAdmin();
  const [tab, setTab] = useState<"new" | "done">("new");
  const [kind, setKind] = useState("");
  const list = (requests ?? []).filter((r) => (tab === "new" ? r.status === "new" : r.status !== "new") && (!kind || r.kind === kind));
  const newCount = (requests ?? []).filter((r) => r.status === "new").length;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="m-0 font-display text-[40px] font-normal leading-none">בקשות מהאתר</h1>
        <p className="mb-0 mt-2 text-sm text-muted">כל מה שגולשים שולחים מהטפסים באתר. שום דבר לא מתפרסם בלי אישור.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {(["new", "done"] as const).map((t) => (
          <Btn key={t} variant={tab === t ? "primary" : "ghost"} onClick={() => setTab(t)}>
            {t === "new" ? `ממתינות (${newCount})` : "טופלו"}
          </Btn>
        ))}
        <span className="flex-1" />
        <label>
          <span className="sr-only">סוג בקשה</span>
          <select value={kind} onChange={(e) => setKind(e.target.value)} className={cn(inputCls, "w-auto cursor-pointer")}>
            <option value="">כל הסוגים</option>
            {Object.entries(KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Card className="overflow-hidden">
        {requests && !list.length && <p className="m-0 p-8 text-center text-muted">{tab === "new" ? "אין בקשות שמחכות. כל הכבוד!" : "עוד אין בקשות שטופלו"}</p>}
        <ul className="m-0 list-none p-0">
          {list.map((r) => (
            <li key={r.id} className="border-b border-ink/[.06] last:border-0">
              <Link to={`/admin/requests/${r.id}`} className="flex items-center gap-3.5 px-4 py-3.5 text-ink hover:bg-paper/70 hover:text-ink">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2">
                    <Badge tone="grey">{KINDS[r.kind].label}</Badge>
                    {r.id.startsWith("demo-") && <Badge tone="amber">דוגמה</Badge>}
                  </span>
                  <span className="truncate text-[15px] font-bold">{reqTitle(r)}</span>
                  <span className="text-[13px] text-muted">
                    {fmtDate(r.createdAt)} · {r.contact.name || "ללא שם"}
                  </span>
                </span>
                <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                <ArrowLeft size={16} className="text-mist" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function RequestPage() {
  const { rid = "" } = useParams();
  const { requests, store, refresh, toast } = useAdmin();
  const nav = useNavigate();
  const [mode, setMode] = useState<"view" | "approve" | "reject" | "update">("view");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [prefill, setPrefill] = useState<Record<string, unknown> | null>(null);
  // The site item already created from this request, if marking the request failed afterwards.
  const [savedId, setSavedId] = useState<string | null>(null);
  const r = requests?.find((x) => x.id === rid);
  if (!requests) return <p className="text-muted">טוען…</p>;
  if (!r) return <p>הבקשה לא נמצאה.</p>;
  const info = KINDS[r.kind];
  const target = info.target ? byId(info.target) : undefined;

  const finish = async (status: RequestStatus, patch?: { adminNote?: string; resultId?: string }) => {
    setBusy(true);
    try {
      await store.setRequest(r.id, status, patch);
      await refresh("requests");
      toast(status === "approved" ? "פורסם באתר" : status === "rejected" ? "הבקשה נדחתה" : "סומן כטופל");
      nav("/admin/requests");
    } catch (e) {
      setMode("view");
      toast(`עדכון הבקשה נכשל${e instanceof Error ? `: ${e.message}` : ""}. נסו שוב.`);
    } finally {
      setBusy(false);
    }
  };

  const startApprove = async () => {
    if (savedId) return finish("approved", { resultId: savedId });
    setBusy(true);
    try {
      // Files sent with the request are private; copy them to the site's media before using them.
      const files = store.publishFiles && r.paths?.length ? await store.publishFiles(r.paths) : r.files;
      setPrefill(info.toItem!({ ...r, files }));
      setMode("approve");
    } catch {
      toast("טעינת הקבצים נכשלה. נסו שוב.");
    } finally {
      setBusy(false);
    }
  };

  if (mode === "approve" && target && info.toItem && prefill) {
    return (
      <ItemEditor
        col={target}
        prefill={prefill}
        saveLabel="אישור ופרסום באתר"
        intro={<p className="m-0 rounded-2xl bg-dairy-bg px-5 py-4 text-[15px] text-deep">הטופס מולא מתוך הבקשה. כדאי להשלים ולתקן, ואז ללחוץ "אישור ופרסום באתר".</p>}
        onDone={(saved) => {
          if (!saved) return setMode("view");
          setSavedId(saved.id);
          finish("approved", { resultId: saved.id });
        }}
      />
    );
  }
  if (mode === "update") {
    const col = byId("updates")!;
    return (
      <ItemEditor
        col={col}
        prefill={{ kind: "warning", text: r.data.details, business: { name: r.data.restaurant, city: r.data.city, country: r.data.country, restaurantId: r.data.restaurantId } }}
        saveLabel="פרסום עדכון כשרות"
        onDone={(saved) => (saved ? finish("handled", { resultId: saved.id, adminNote: "פורסם עדכון כשרות" }) : setMode("view"))}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Btn variant="quiet" className="px-2.5" onClick={() => nav("/admin/requests")}>
          → חזרה לבקשות
        </Btn>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{info.label}</Badge>
        <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
        {r.id.startsWith("demo-") && <Badge tone="amber">בקשה לדוגמה</Badge>}
      </div>
      <h1 className="m-0 font-display text-[36px] font-normal leading-tight">{reqTitle(r)}</h1>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="p-6">
          <h2 className="mb-4 mt-0 text-lg font-bold">מה נשלח</h2>
          <dl className="m-0 grid gap-x-6 gap-y-3 sm:grid-cols-[140px_minmax(0,1fr)]">
            {Object.entries(info.fields).map(([k, label]) =>
              r.data[k] ? (
                <div key={k} className="contents">
                  <dt className="text-[13px] font-bold text-muted">{label}</dt>
                  <dd className="m-0 whitespace-pre-wrap text-[15px] leading-[1.6]">{r.data[k] === "yes" || r.data[k] === "on" ? "כן" : r.data[k]}</dd>
                </div>
              ) : null,
            )}
          </dl>
          {r.kind === "question" && !r.data.publish && (
            <p className="mb-0 mt-4 rounded-xl bg-meat-bg px-4 py-3 text-[14px] font-bold text-meat">הפונה לא אישר/ה לפרסם את השאלה במאגר. אפשר לענות לו ישירות.</p>
          )}
          {!!r.files?.length && (
            <div className="mt-5 flex flex-wrap gap-3">
              {r.files.map((f) => (
                <a key={f} href={mediaSrc(f)} target="_blank" rel="noreferrer">
                  <img src={mediaSrc(f)} alt="קובץ מצורף" className="h-28 w-28 rounded-xl bg-paper object-cover" />
                </a>
              ))}
            </div>
          )}
        </Card>
        <div className="flex flex-col gap-5">
          <Card className="p-6">
            <h2 className="mb-3 mt-0 text-lg font-bold">הפונה</h2>
            <p className="m-0 text-[15px]">{r.contact.name || "ללא שם"}</p>
            {r.contact.phone && (
              <p className="mb-0 mt-1.5 text-[15px]">
                <a href={`https://wa.me/${r.contact.phone.replace(/\D/g, "").replace(/^0/, "972")}`} target="_blank" rel="noreferrer" dir="ltr">
                  {r.contact.phone}
                </a>
              </p>
            )}
            {r.contact.email && (
              <p className="mb-0 mt-1.5 text-[15px]">
                <a href={`mailto:${r.contact.email}`}>{r.contact.email}</a>
              </p>
            )}
            <p className="mb-0 mt-3 text-[13px] text-muted">נשלח ב-{fmtDate(r.createdAt)}</p>
          </Card>
          {r.reply && (
            <Card className="p-6">
              <h2 className="mb-2 mt-0 text-base font-bold">תשובת המשגיח</h2>
              <p className="m-0 whitespace-pre-wrap text-[15px]">{r.reply}</p>
              {r.repliedBy && <p className="mb-0 mt-2 text-xs text-muted" dir="ltr">{r.repliedBy}</p>}
            </Card>
          )}
          {r.adminNote && (
            <Card className="p-6">
              <h2 className="mb-2 mt-0 text-base font-bold">הערה</h2>
              <p className="m-0 text-[15px]">{r.adminNote}</p>
            </Card>
          )}
        </div>
      </div>

      {r.status === "new" && mode === "view" && (
        <div className="flex flex-wrap gap-3">
          {target ? (
            <Btn variant="primary" className="h-11 px-6" onClick={startApprove} disabled={busy}>
              {savedId ? "סימון הבקשה כמאושרת" : busy ? "מכין…" : "עריכה ואישור"}
            </Btn>
          ) : (
            <>
              {r.kind === "report" && (
                <Btn variant="primary" className="h-11 px-6" onClick={() => setMode("update")}>
                  פרסום עדכון כשרות
                </Btn>
              )}
              <Btn className="h-11" onClick={() => finish("handled")} disabled={busy}>
                סימון כטופל
              </Btn>
            </>
          )}
          <Btn variant="danger" className="h-11" onClick={() => setMode("reject")}>
            דחייה
          </Btn>
        </div>
      )}
      {mode === "reject" && (
        <Card className="flex flex-col gap-3 p-6">
          <label htmlFor="reject-reason" className="text-[13px] font-bold">
            סיבת הדחייה (פנימי)
          </label>
          <textarea id="reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className={cn(inputCls, "h-auto py-2.5")} />
          <div className="flex gap-3">
            <Btn variant="danger" onClick={() => finish("rejected", { adminNote: reason })} disabled={busy}>
              דחיית הבקשה
            </Btn>
            <Btn variant="quiet" onClick={() => setMode("view")}>
              ביטול
            </Btn>
          </div>
        </Card>
      )}
    </div>
  );
}

/* ───────────── Dashboard ───────────── */

/** Parses "2027-04-20", "20.04.2027" or "20/04/2027". */
function parseDate(s: unknown): Date | null {
  if (typeof s !== "string" || !s) return null;
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/(\d{1,2})[./](\d{1,2})[./](\d{4})/);
  return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
}

function ImportCard() {
  const { store, data, refresh, toast } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string[] | null>(null);
  useEffect(() => {
    if (store.importedCollections) store.importedCollections().then(setDone, () => setDone([]));
    else setDone([]);
  }, [store]);
  const loaded = done && COLLECTIONS.every((c) => data[c.id]);
  // Lists that are still empty in the database, have content in the site's code, and were never imported.
  const missing = loaded ? COLLECTIONS.filter((c) => !done.includes(c.id) && !data[c.id]!.length && seed(c.id).length) : [];
  if (!store.importAll || !missing.length) return null;
  const run = async () => {
    setBusy(true);
    try {
      const n = await store.importAll!();
      await refresh();
      toast(`הועברו ${n} פריטים`);
    } catch (e) {
      toast(e instanceof Error ? `ההעברה נכשלה: ${e.message}` : "ההעברה נכשלה");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className="flex flex-wrap items-center gap-4 border-blue/30 bg-dairy-bg p-6">
      <div className="min-w-[240px] flex-1">
        <h2 className="m-0 text-lg font-bold">יש תוכן מהאתר שעוד לא הועבר לניהול</h2>
        <p className="mb-0 mt-1 text-[15px] text-muted">{missing.map((c) => c.label).join(", ")}. לחיצה אחת מעבירה אותו. מה שכבר הוספת בניהול נשאר.</p>
      </div>
      <Btn variant="primary" className="h-11 px-6" onClick={run} disabled={busy}>
        {busy ? "מעביר…" : "העברת התוכן הקיים"}
      </Btn>
    </Card>
  );
}

export function Dashboard() {
  const { data, requests } = useAdmin();
  const pending = (requests ?? []).filter((r) => r.status === "new");
  const soon = Date.now() + 30 * 864e5;
  const expiring = [
    ...(data.restaurants ?? []).map((x) => ({ c: "restaurants", x, d: parseDate(x.certValidUntil) })),
    ...(data.mashgichim ?? []).map((x) => ({ c: "mashgichim", x, d: parseDate(x.certExpires) })),
  ]
    .filter((e) => e.d && +e.d < soon)
    .sort((a, b) => +a.d! - +b.d!);
  const waitingRabbi = (data.qa ?? []).filter((x) => x.pending === true);
  const checking = (data.restaurants ?? []).filter((x) => x.status === "בבדיקה");
  const noMashgiach = (data.restaurants ?? []).filter((x) => x.authority === "vaad" && !x.mashgiach);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="m-0 font-display text-[44px] font-normal leading-none">שלום 👋</h1>
      <ImportCard />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat to="/admin/requests" n={pending.length} label="בקשות ממתינות" tone={pending.length ? "accent" : undefined} icon={<Inbox size={18} />} />
        <Stat to="/admin/c/restaurants" n={expiring.length} label="תעודות שפגות בחודש הקרוב" tone={expiring.length ? "accent" : undefined} icon={<AlertTriangle size={18} />} />
        <Stat to="/admin/c/qa" n={waitingRabbi.length} label="תשובות שמחכות לרב" />
        <Stat to="/admin/c/restaurants" n={checking.length} label="עסקים בבדיקה" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 mt-0 text-lg font-bold">בקשות אחרונות</h2>
          {pending.length ? (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {pending.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <Link to={`/admin/requests/${r.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 text-ink hover:bg-paper hover:text-ink">
                    <Badge>{KINDS[r.kind].label}</Badge>
                    <span className="min-w-0 flex-1 truncate text-[15px]">{reqTitle(r)}</span>
                    <span className="text-xs text-muted">{fmtDate(r.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-muted">אין בקשות שמחכות.</p>
          )}
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 mt-0 text-lg font-bold">דורש תשומת לב</h2>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {expiring.slice(0, 5).map(({ c, x, d }) => (
              <li key={c + x.id}>
                <Link to={`/admin/c/${c}/${encodeURIComponent(x.id)}`} className="flex items-center gap-3 rounded-xl px-2 py-2 text-ink hover:bg-paper hover:text-ink">
                  <Badge tone={+d! < Date.now() ? "red" : "amber"}>{+d! < Date.now() ? "פגה" : "פגה בקרוב"}</Badge>
                  <span className="min-w-0 flex-1 truncate text-[15px]">{titleOf(c as CollectionId, x)}</span>
                  <span className="text-xs text-muted">{d!.toLocaleDateString("he-IL")}</span>
                </Link>
              </li>
            ))}
            {noMashgiach.length > 0 && (
              <li>
                <Link to="/admin/c/restaurants" className="flex items-center gap-3 rounded-xl px-2 py-2 text-ink hover:bg-paper hover:text-ink">
                  <Badge tone="amber">חסר משגיח</Badge>
                  <span className="text-[15px]">{noMashgiach.length} עסקים בהשגחת הוועד בלי משגיח משויך</span>
                </Link>
              </li>
            )}
            {!expiring.length && !noMashgiach.length && <li className="text-muted">הכל מסודר.</li>}
          </ul>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 mt-0 text-lg font-bold">תוכן באתר</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COLLECTIONS.map((c) => (
            <Link key={c.id} to={`/admin/c/${c.id}`} className="flex items-center justify-between rounded-2xl bg-paper px-4 py-3.5 text-ink hover:bg-tint hover:text-ink">
              <span className="text-[15px] font-bold">{c.label}</span>
              <span className="font-display text-2xl">{data[c.id]?.length ?? "…"}</span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Stat({ to, n, label, tone, icon }: { to: string; n: number; label: string; tone?: "accent"; icon?: React.ReactNode }) {
  return (
    <Link to={to} className={cn("flex flex-col gap-2 rounded-[20px] border border-ink/[.08] p-5 hover:-translate-y-px hover:shadow-md", tone ? "bg-accent text-white hover:text-white" : "bg-white text-ink hover:text-ink")}>
      <span className="flex items-center justify-between">
        <span className="font-display text-[44px] leading-none">{n}</span>
        {icon}
      </span>
      <span className={cn("text-sm", tone ? "text-white" : "text-muted")}>{label}</span>
    </Link>
  );
}

/* ───────────── Activity log ───────────── */

const ACTION: Record<string, string> = { create: "הוסיף/ה", update: "עדכן/ה", delete: "מחק/ה", approve: "אישר/ה", reject: "דחה/תה" };

export function LogPage() {
  const { store } = useAdmin();
  const [log, setLog] = useState<Awaited<ReturnType<typeof store.log>> | null>(null);
  useMemo(() => {
    store.log().then(setLog);
  }, [store]);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="m-0 font-display text-[40px] font-normal leading-none">יומן שינויים</h1>
      <Card className="overflow-hidden">
        {log && !log.length && <p className="m-0 p-8 text-center text-muted">עוד לא נעשו שינויים.</p>}
        <ul className="m-0 list-none p-0">
          {(log ?? []).map((e, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-ink/[.06] px-5 py-3 text-[15px] last:border-0">
              <span className="font-bold">{e.who}</span>
              <span>{ACTION[e.action]}</span>
              <Badge>{byId(e.collection)?.single ?? e.collection}</Badge>
              <span className="min-w-0 flex-1 truncate">{e.title}</span>
              <span className="text-xs text-muted">{new Date(e.at).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" })}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* ───────────── Team ───────────── */

export function UsersPage() {
  const { store, toast } = useAdmin();
  const [list, setList] = useState<{ user_id: string; email: string; role: "admin" | "editor" }[] | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "editor">("editor");
  const load = () => store.users?.list().then(setList).catch((e) => toast(e.message));
  useMemo(load, [store]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!store.users) return <p className="text-muted">ניהול משתמשים יופעל אחרי החיבור למסד הנתונים.</p>;

  const add = async () => {
    try {
      const r = await store.users!.grant(email, role);
      if (r === "not_found") return toast("אין חשבון עם המייל הזה. צריך קודם להירשם בדף הכניסה לניהול.");
      setEmail("");
      toast("ההרשאה ניתנה");
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "נכשל");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="m-0 font-display text-[40px] font-normal leading-none">משתמשים והרשאות</h1>
        <p className="mb-0 mt-2 text-sm text-muted">מנהל ראשי: הכל, כולל משתמשים. עורך: תוכן ובקשות.</p>
      </div>
      <Card className="overflow-hidden">
        <ul className="m-0 list-none p-0">
          {(list ?? []).map((u) => (
            <li key={u.user_id} className="flex items-center gap-3 border-b border-ink/[.06] px-5 py-3 last:border-0">
              <span dir="ltr" className="min-w-0 flex-1 truncate text-start text-[15px]">{u.email}</span>
              <Badge tone={u.role === "admin" ? "blue" : "grey"}>{u.role === "admin" ? "מנהל ראשי" : "עורך"}</Badge>
              <Btn
                variant="quiet"
                disabled={u.email === (store as { email?: string }).email}
                title={u.email === (store as { email?: string }).email ? "אי אפשר להסיר את עצמך" : undefined}
                onClick={async () => {
                  if (!window.confirm(`להסיר את ההרשאה של ${u.email}?`)) return;
                  try {
                    await store.users!.revoke(u.user_id);
                    load();
                  } catch (e) {
                    toast(e instanceof Error ? e.message : "נכשל");
                  }
                }}
              >
                הסרה
              </Btn>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="flex flex-col gap-3 p-6">
        <h2 className="m-0 text-lg font-bold">הוספת משתמש</h2>
        <p className="m-0 text-sm text-muted">האדם נרשם קודם בדף הכניסה (/admin → "יצירת חשבון"), ואז מוסיפים כאן את המייל שלו.</p>
        <div className="flex flex-wrap gap-3">
          <input type="email" dir="ltr" placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="אימייל" className={cn(inputCls, "min-w-[240px] flex-1 text-right")} />
          <select value={role} onChange={(e) => setRole(e.target.value as "admin" | "editor")} aria-label="הרשאה" className={cn(inputCls, "w-auto cursor-pointer")}>
            <option value="editor">עורך</option>
            <option value="admin">מנהל ראשי</option>
          </select>
          <Btn variant="primary" className="h-11" onClick={add} disabled={!email.includes("@")}>
            הוספה
          </Btn>
        </div>
      </Card>
    </div>
  );
}
