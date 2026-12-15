/**
 * The mashgichim's own area at /mashgiach: messages from visitors, notices for their restaurants,
 * and general kashrut updates. A mashgiach signs in with the email on his card in the admin;
 * the database functions in supabase/mashgiach.sql check every action.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { ArrowLeft, Building2, ImagePlus, Inbox, LogOut, Megaphone, Trash2, UserRound, X } from "lucide-react";
import { recovery, supabase } from "@/lib/supabase";
import { cleanUrls } from "@/lib/safe-url";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/kasher/LogoMark";
import { UPDATE_KINDS, type UpdateKind } from "@/data/kashrut-updates";
import { Login } from "@/admin/Login";
import { NewPassword } from "@/admin/NewPassword";
import { Badge, Btn, Card, fmtDate, inputCls, mediaSrc, Thumb } from "@/admin/ui";

type Me = { id: string; name: string; email: string; phone?: string; whatsapp?: string; photo?: string; role?: string; countries?: string[]; cities?: string[] };
type Rest = { id: string; name: string; city?: string; country?: string; img?: string; updates?: { date: string; text: string }[] };
type Msg = { id: string; created_at: string; status: string; data: Record<string, string>; contact: { name?: string; phone?: string; email?: string }; reply?: string; replied_at?: string };
type GeneralUpdate = { id: string; date: string; kind: UpdateKind; text: string; business: { name?: string }; images?: string[] };

const sb = supabase!;
const today = () => new Date().toISOString().slice(0, 10);
const kindLabel = (k: string) => UPDATE_KINDS.find((x) => x.id === k)?.label ?? k;
const errText = (e: unknown) => (e && typeof e === "object" && "message" in e ? String((e as { message: string }).message) : "משהו השתבש");

const auth = {
  async signIn(email: string, password: string) {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message === "Invalid login credentials" ? "האימייל או הסיסמה שגויים" : error.message);
  },
  async signUp(email: string, password: string) {
    const { error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + import.meta.env.BASE_URL + "mashgiach" } });
    if (error) throw new Error(error.message);
  },
  async resetPassword(email: string) {
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + import.meta.env.BASE_URL + "mashgiach" });
    if (error) throw new Error(error.message);
  },
  signOut() {
    sb.auth.signOut();
  },
};

export default function MashgiachApp() {
  const [state, setState] = useState<{ ready: boolean; session: Session | null; me: Me | null }>({ ready: false, session: null, me: null });

  useEffect(() => {
    if (!supabase) return;
    const apply = async (s: Session | null) => {
      const me = s ? ((await sb.rpc("my_mashgiach")).data as Me | null) : null;
      setState({ ready: true, session: s, me });
    };
    sb.auth.getSession().then(({ data }) => apply(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => {
      setTimeout(() => apply(s), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase)
    return (
      <main dir="rtl" lang="he" className="p-8">
        <h1 className="m-0 text-xl">ממשק המשגיחים</h1>
        <p>הממשק עוד לא מחובר למסד הנתונים.</p>
      </main>
    );
  if (!state.ready) return null;
  if (recovery.active && state.session) return <NewPassword onDone={() => setState({ ...state })} />;
  if (!state.session || !state.me)
    return (
      <Login
        store={auth}
        subtitle="כניסת משגיחי כשרות"
        denied={state.session?.user.email}
        deniedText="המייל הזה עוד לא רשום כמשגיח. מנהל/ת האתר צריך/ה לכתוב אותו בכרטיס המשגיח שלך."
      />
    );
  return <Portal me={state.me} />;
}

/* ───────────── Layout and data ───────────── */

function Portal({ me }: { me: Me }) {
  const [rests, setRests] = useState<Rest[] | null>(null);
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [mine, setMine] = useState<GeneralUpdate[] | null>(null);
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    const [r, m, u] = await Promise.all([
      sb.rpc("mashgiach_restaurants"),
      sb.from("requests").select("*").eq("kind", "contact").order("created_at", { ascending: false }),
      sb.from("content").select("data").eq("collection", "updates").eq("data->>postedBy", me.id).order("sort"),
    ]);
    if (r.error || m.error || u.error) setToast("חלק מהמידע לא נטען. רעננו את העמוד.");
    setRests((r.data as Rest[]) ?? []);
    setMsgs(cleanUrls((m.data as Msg[]) ?? []));
    setMine(((u.data ?? []) as { data: GeneralUpdate }[]).map((x) => x.data));
  }, [me.email]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const ctx: Ctx = { me, rests, msgs, mine, reload: load, toast: setToast };
  const newCount = (msgs ?? []).filter((m) => m.status === "new").length;
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn("inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] text-ink hover:bg-white hover:text-ink", isActive && "bg-white font-bold text-blue shadow-sm hover:text-blue");

  return (
    <div dir="rtl" lang="he" className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-ink/[.06] bg-[#E6EBF7]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[900px] items-center gap-3 px-4 pt-3">
          <LogoMark className="h-9 w-9 text-deep" />
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-display text-[22px]">
              כשר <span className="text-blue">כשר</span>
            </span>
            <span className="mt-0.5 truncate text-xs text-muted">ממשק משגיחים · {me.name}</span>
          </span>
          <span className="flex-1" />
          <Btn variant="quiet" onClick={auth.signOut} aria-label="יציאה">
            <LogOut size={16} /> <span className="hidden sm:inline">יציאה</span>
          </Btn>
        </div>
        <nav aria-label="ממשק משגיחים" className="mx-auto flex max-w-[900px] gap-1 overflow-x-auto px-3 py-2">
          <NavLink to="/mashgiach" end className={tab}>
            <Inbox size={17} /> פניות
            {newCount > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">{newCount}</span>}
          </NavLink>
          <NavLink to="/mashgiach/new" className={tab}>
            <Megaphone size={17} /> עדכון חדש
          </NavLink>
          <NavLink to="/mashgiach/restaurants" className={tab}>
            <Building2 size={17} /> העסקים שלי
          </NavLink>
          <NavLink to="/mashgiach/profile" className={tab}>
            <UserRound size={17} /> הפרטים שלי
          </NavLink>
        </nav>
      </header>
      <main className="mx-auto max-w-[900px] px-4 py-7">
        <Routes>
          <Route index element={<Messages ctx={ctx} />} />
          <Route path="messages/:id" element={<MessagePage ctx={ctx} />} />
          <Route path="new" element={<NewUpdate ctx={ctx} />} />
          <Route path="restaurants" element={<Restaurants ctx={ctx} />} />
          <Route path="profile" element={<Profile ctx={ctx} />} />
        </Routes>
      </main>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center">
        {toast && <span className="rounded-full bg-ink px-5 py-3 text-sm font-bold text-white shadow-lg">{toast}</span>}
      </div>
    </div>
  );
}

type Ctx = { me: Me; rests: Rest[] | null; msgs: Msg[] | null; mine: GeneralUpdate[] | null; reload: () => Promise<void>; toast: (s: string) => void };

const H1 = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => (
  <div className="mb-5">
    <h1 className="m-0 font-display text-[36px] font-normal leading-none">{children}</h1>
    {sub && <p className="mb-0 mt-2 text-sm text-muted">{sub}</p>}
  </div>
);

/* ───────────── Visitor messages ───────────── */

function Messages({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<"new" | "done">("new");
  const list = (ctx.msgs ?? []).filter((m) => (tab === "new" ? m.status === "new" : m.status !== "new"));
  return (
    <>
      <H1 sub="הודעות שגולשים שלחו מעמודי העסקים שלך">פניות מגולשים</H1>
      <div className="mb-4 flex gap-2">
        <Btn variant={tab === "new" ? "primary" : "ghost"} onClick={() => setTab("new")}>
          ממתינות ({(ctx.msgs ?? []).filter((m) => m.status === "new").length})
        </Btn>
        <Btn variant={tab === "done" ? "primary" : "ghost"} onClick={() => setTab("done")}>
          נענו
        </Btn>
      </div>
      <Card className="overflow-hidden">
        {ctx.msgs && !list.length && <p className="m-0 p-8 text-center text-muted">{tab === "new" ? "אין פניות שמחכות לתשובה." : "עוד אין פניות שנענו."}</p>}
        {!ctx.msgs && <p className="m-0 p-8 text-center text-muted">טוען…</p>}
        <ul className="m-0 list-none p-0">
          {list.map((m) => (
            <li key={m.id} className="border-b border-ink/[.06] last:border-0">
              <Link to={`/mashgiach/messages/${m.id}`} className="flex items-center gap-3 px-4 py-3.5 text-ink hover:bg-paper/70 hover:text-ink">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-[13px] font-bold text-blue">{m.data.restaurant}</span>
                  <span className="truncate text-[15px]">{m.data.message}</span>
                  <span className="text-[13px] text-muted">
                    {fmtDate(m.created_at)} · {m.contact.name || "ללא שם"}
                  </span>
                </span>
                {m.status === "new" ? <Badge tone="blue">חדשה</Badge> : <Badge tone="green">נענתה</Badge>}
                <ArrowLeft size={16} className="text-mist" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

function MessagePage({ ctx }: { ctx: Ctx }) {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const m = ctx.msgs?.find((x) => x.id === id);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (m?.reply) setReply(m.reply);
  }, [m?.reply]);
  if (!ctx.msgs) return <p className="text-muted">טוען…</p>;
  if (!m) return <p>הפנייה לא נמצאה.</p>;

  const phone = (m.contact.phone ?? "").replace(/\D/g, "").replace(/^0/, "972");
  const signed = `${reply.trim()}\n\n${ctx.me.name}, משגיח כשרות · כשר כשר`;
  const save = async (then?: (w: Window | null) => void, popup = false) => {
    if (!reply.trim()) return ctx.toast("כתבו קודם תשובה");
    // Open the WhatsApp tab during the click, or mobile browsers block it after the save finishes.
    const w = popup ? window.open("about:blank", "_blank") : null;
    setBusy(true);
    const { error } = await sb.rpc("mashgiach_reply", { p_id: m.id, p_reply: reply.trim() });
    setBusy(false);
    if (error) {
      w?.close();
      return ctx.toast(errText(error));
    }
    await ctx.reload();
    ctx.toast("התשובה נשמרה");
    then?.(w);
  };

  return (
    <>
      <Btn variant="quiet" className="mb-3 px-2.5" onClick={() => nav("/mashgiach")}>
        → חזרה לפניות
      </Btn>
      <H1 sub={`${fmtDate(m.created_at)} · ${m.data.restaurant}`}>פנייה מ{m.contact.name || "גולש"}</H1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
        <Card className="p-5">
          <p className="m-0 whitespace-pre-wrap text-[16px] leading-[1.7]">{m.data.message}</p>
        </Card>
        <Card className="p-5 text-[15px]">
          <p className="m-0 font-bold">{m.contact.name || "ללא שם"}</p>
          {m.contact.phone && (
            <p className="mb-0 mt-1.5" dir="ltr">
              <a href={`tel:${m.contact.phone}`}>{m.contact.phone}</a>
            </p>
          )}
          {m.contact.email && (
            <p className="mb-0 mt-1.5 break-all" dir="ltr">
              <a href={`mailto:${m.contact.email}`}>{m.contact.email}</a>
            </p>
          )}
        </Card>
      </div>

      <Card className="mt-4 flex flex-col gap-3 p-5">
        <label htmlFor="reply" className="text-[13px] font-bold">
          התשובה שלך
        </label>
        <textarea id="reply" value={reply} onChange={(e) => setReply(e.target.value)} rows={5} className={cn(inputCls, "h-auto resize-y py-2.5 leading-[1.6]")} />
        <p className="m-0 text-xs text-muted">התשובה נשמרת כאן, ונשלחת לגולש בוואטסאפ או במייל מהטלפון שלך.</p>
        <div className="flex flex-wrap gap-2">
          {phone && (
            <Btn variant="primary" disabled={busy} onClick={() => save((w) => {
                const url = `https://wa.me/${phone}?text=${encodeURIComponent(signed)}`;
                if (w) w.location.href = url;
                else window.open(url, "_blank");
              }, true)}>
              שמירה ושליחה בוואטסאפ
            </Btn>
          )}
          {m.contact.email && (
            <Btn variant={phone ? "ghost" : "primary"} disabled={busy} onClick={() => save(() => (location.href = `mailto:${m.contact.email}?subject=${encodeURIComponent(`תשובה מהמשגיח · ${m.data.restaurant}`)}&body=${encodeURIComponent(signed)}`))}>
              שמירה ושליחה במייל
            </Btn>
          )}
          <Btn disabled={busy} onClick={() => save()}>
            שמירה בלבד
          </Btn>
        </div>
      </Card>
    </>
  );
}

/* ───────────── Posting updates ───────────── */

function Images({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const urls: string[] = [];
    for (const f of [...files].slice(0, 6)) {
      const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `updates/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await sb.storage.from("media").upload(path, f, { contentType: f.type });
      if (!error) urls.push(sb.storage.from("media").getPublicUrl(path).data.publicUrl);
    }
    setBusy(false);
    onChange([...value, ...urls]);
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      {value.map((v, i) => (
        <span key={v} className="relative">
          <img src={mediaSrc(v)} alt="" className="h-20 w-20 rounded-xl bg-paper object-cover" />
          <button type="button" aria-label="הסרת התמונה" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute -end-2 -top-2 grid h-6 w-6 cursor-pointer place-items-center rounded-full border-0 bg-ink text-white">
            <X size={13} />
          </button>
        </span>
      ))}
      <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-ink/[.16] bg-white px-4 text-sm font-bold hover:border-ink/40">
        <ImagePlus size={15} /> {busy ? "מעלה…" : "הוספת תמונות"}
        <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => pick(e.target.files)} />
      </label>
    </div>
  );
}

const Field = ({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) => (
  <label className={cn("flex flex-col gap-1.5 text-[13px] font-bold", wide && "md:col-span-2")}>
    {label}
    {children}
  </label>
);

function NewUpdate({ ctx }: { ctx: Ctx }) {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const rests = ctx.rests ?? [];
  const [mode, setMode] = useState<"restaurant" | "general">(params.get("r") || rests.length ? "restaurant" : "general");
  const [rid, setRid] = useState(params.get("r") ?? "");
  const [date, setDate] = useState(today());
  const [text, setText] = useState("");
  const [general, setGeneral] = useState(false);
  const [kind, setKind] = useState<UpdateKind>("warning");
  const [images, setImages] = useState<string[]>([]);
  const [biz, setBiz] = useState({ name: "", type: "", city: "", country: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!rid && rests.length) setRid(rests[0].id);
  }, [rests, rid]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return ctx.toast("כתבו את נוסח העדכון");
    setBusy(true);
    const { error } =
      mode === "restaurant"
        ? await sb.rpc("mashgiach_post_restaurant_update", { p_restaurant: rid, p_text: text.trim(), p_date: date, p_general: general, p_kind: kind, p_images: images })
        : await sb.rpc("mashgiach_post_update", {
            p_kind: kind,
            p_text: text.trim(),
            p_date: date,
            p_business: Object.fromEntries(Object.entries(biz).filter(([, v]) => v.trim())),
            p_images: images,
          });
    setBusy(false);
    if (error) return ctx.toast(errText(error));
    await ctx.reload();
    ctx.toast("העדכון פורסם באתר");
    nav(mode === "restaurant" ? "/mashgiach/restaurants" : "/mashgiach/profile");
  };

  // About a business outside his supervision a mashgiach may only post a public warning.
  const showKind = mode === "restaurant" && general;
  useEffect(() => {
    if (mode === "general") setKind("warning");
  }, [mode]);
  return (
    <>
      <H1 sub="העדכון מתפרסם באתר מיד">עדכון חדש</H1>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Btn variant={mode === "restaurant" ? "primary" : "ghost"} onClick={() => setMode("restaurant")} disabled={!rests.length}>
            הודעה למסעדה
          </Btn>
          <Btn variant={mode === "general" ? "primary" : "ghost"} onClick={() => setMode("general")}>
            עדכון כשרות כללי
          </Btn>
        </div>
        {mode === "restaurant" && !rests.length && ctx.rests && <p className="m-0 text-sm text-muted">עוד לא שויכו אליך עסקים. מנהל/ת האתר משייך/ת אותם בכרטיס המסעדה.</p>}

        <Card className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
          {mode === "restaurant" ? (
            <Field label="המסעדה" wide>
              <select value={rid} onChange={(e) => setRid(e.target.value)} className={cn(inputCls, "cursor-pointer")}>
                {rests.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · {r.city}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <>
              <p className="m-0 rounded-xl bg-paper px-4 py-3 text-sm leading-[1.6] text-muted md:col-span-2">
                עדכון על עסק שלא בהשגחתך מתפרסם כ"אזהרה לציבור". הענקה, חידוש, השעיה או הסרה של כשרות מתפרסמות דרך הוועד.
              </p>
              <Field label="שם העסק">
                <input value={biz.name} onChange={(e) => setBiz({ ...biz, name: e.target.value })} className={inputCls} required />
              </Field>
              <Field label="סוג (מסעדה, מלון, מוצר…)">
                <input value={biz.type} onChange={(e) => setBiz({ ...biz, type: e.target.value })} className={inputCls} />
              </Field>
              <Field label="עיר">
                <input value={biz.city} onChange={(e) => setBiz({ ...biz, city: e.target.value })} className={inputCls} />
              </Field>
              <Field label="מדינה">
                <input value={biz.country} onChange={(e) => setBiz({ ...biz, country: e.target.value })} className={inputCls} />
              </Field>
            </>
          )}
          <Field label="תאריך">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </Field>
          {showKind && (
            <Field label="סוג העדכון">
              <select value={kind} onChange={(e) => setKind(e.target.value as UpdateKind)} className={cn(inputCls, "cursor-pointer")}>
                {UPDATE_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="נוסח העדכון" wide>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={mode === "restaurant" ? "למשל: המסעדה סגורה בחול המועד. השעות חוזרות לרגיל ביום ראשון." : ""} className={cn(inputCls, "h-auto resize-y py-2.5 font-normal leading-[1.6]")} />
          </Field>
          {mode === "restaurant" && (
            <label className="inline-flex cursor-pointer items-center gap-3 text-[15px] md:col-span-2">
              <input type="checkbox" checked={general} onChange={(e) => setGeneral(e.target.checked)} className="h-5 w-5 cursor-pointer accent-[hsl(var(--blue))]" />
              לפרסם גם בעמוד עדכוני הכשרות הכללי
            </label>
          )}
          {(mode === "general" || general) && (
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <span className="text-[13px] font-bold">תמונות (תעודה, שלט, תווית)</span>
              <Images value={images} onChange={setImages} />
            </div>
          )}
        </Card>
        <div>
          <Btn type="submit" variant="primary" className="h-12 px-7" disabled={busy || (mode === "restaurant" && !rid)}>
            {busy ? "מפרסם…" : "פרסום באתר"}
          </Btn>
        </div>
      </form>
    </>
  );
}

/* ───────────── My restaurants and my notices ───────────── */

function Restaurants({ ctx }: { ctx: Ctx }) {
  const [confirm, setConfirm] = useState("");
  const remove = async (rid: string, u: { date: string; text: string }) => {
    const { error } = await sb.rpc("mashgiach_delete_restaurant_notice", { p_restaurant: rid, p_date: String(u.date), p_text: u.text });
    if (error) return ctx.toast(errText(error));
    setConfirm("");
    await ctx.reload();
    ctx.toast("ההודעה הוסרה");
  };
  return (
    <>
      <H1 sub="העסקים שבהשגחתך, וההודעות שמופיעות בעמוד של כל אחד">העסקים שלי</H1>
      {ctx.rests && !ctx.rests.length && (
        <Card className="p-8 text-center text-muted">עוד לא שויכו אליך עסקים. מנהל/ת האתר משייך/ת אותם בכרטיס המסעדה, בשדה "משגיח".</Card>
      )}
      <div className="flex flex-col gap-4">
        {(ctx.rests ?? []).map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex items-center gap-3">
              <Thumb src={r.img} className="h-14 w-14" />
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-[17px] font-bold">{r.name}</p>
                <p className="m-0 mt-0.5 text-[13px] text-muted">
                  {r.city} · {r.country}
                </p>
              </div>
              <Link to={`/mashgiach/new?r=${encodeURIComponent(r.id)}`} className="inline-flex h-10 items-center rounded-full bg-blue px-4 text-sm font-bold text-white hover:bg-deep hover:text-white">
                הודעה חדשה
              </Link>
            </div>
            {!!r.updates?.length && (
              <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
                {r.updates.map((u, i) => {
                  const key = `${r.id}:${i}`;
                  return (
                    <li key={key} className="flex items-start gap-3 rounded-xl bg-paper px-4 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="text-xs font-bold text-blue">{fmtDate(u.date)}</span>
                        <span className="mt-1 block text-[15px] leading-[1.55]">{u.text}</span>
                      </span>
                      {confirm === key ? (
                        <span className="flex shrink-0 items-center gap-1">
                          <Btn variant="danger" className="h-8 px-3" onClick={() => remove(r.id, u)}>
                            הסרה
                          </Btn>
                          <Btn variant="quiet" className="h-8 px-2" onClick={() => setConfirm("")}>
                            ביטול
                          </Btn>
                        </span>
                      ) : (
                        <Btn variant="quiet" className="h-8 px-2 hover:text-accent" aria-label="הסרת ההודעה" onClick={() => setConfirm(key)}>
                          <Trash2 size={15} />
                        </Btn>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}

function Profile({ ctx }: { ctx: Ctx }) {
  const { me } = ctx;
  const [confirm, setConfirm] = useState("");
  const remove = async (id: string) => {
    const { error } = await sb.rpc("mashgiach_delete_update", { p_id: id });
    if (error) return ctx.toast(errText(error));
    setConfirm("");
    await ctx.reload();
    ctx.toast("העדכון הוסר");
  };
  const rows = useMemo(
    () =>
      [
        ["טלפון", me.phone],
        ["וואטסאפ", me.whatsapp],
        ["אימייל", me.email],
        ["מדינות", me.countries?.join(", ")],
        ["ערים", me.cities?.join(", ")],
      ].filter(([, v]) => v) as [string, string][],
    [me],
  );
  return (
    <>
      <H1>הפרטים שלי</H1>
      <Card className="flex flex-wrap items-center gap-5 p-5">
        <Thumb src={me.photo} className="h-20 w-20 rounded-full" />
        <div className="min-w-0 flex-1">
          <p className="m-0 text-xl font-bold">{me.name}</p>
          {me.role && <p className="m-0 mt-1 text-sm text-muted">{me.role}</p>}
          <dl className="m-0 mt-3 grid grid-cols-[90px_minmax(0,1fr)] gap-y-1.5 text-[15px]">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="m-0 break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Card>
      <p className="mb-8 mt-2 text-xs text-muted">לשינוי הפרטים פנו למנהל/ת האתר.</p>

      <h2 className="mb-3 mt-0 text-lg font-bold">עדכוני כשרות שפרסמתי</h2>
      <Card className="overflow-hidden">
        {ctx.mine && !ctx.mine.length && <p className="m-0 p-6 text-center text-muted">עוד לא פרסמת עדכונים כלליים.</p>}
        <ul className="m-0 list-none p-0">
          {(ctx.mine ?? []).map((u) => (
            <li key={u.id} className="flex items-start gap-3 border-b border-ink/[.06] px-4 py-3 last:border-0">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <Badge>{kindLabel(u.kind)}</Badge>
                  <span className="text-[15px] font-bold">{u.business?.name}</span>
                  <span className="text-xs text-muted">{fmtDate(u.date)}</span>
                </span>
                <span className="mt-1 block text-[15px] leading-[1.55] text-muted">{u.text}</span>
              </span>
              {confirm === u.id ? (
                <span className="flex shrink-0 items-center gap-1">
                  <Btn variant="danger" className="h-8 px-3" onClick={() => remove(u.id)}>
                    הסרה
                  </Btn>
                  <Btn variant="quiet" className="h-8 px-2" onClick={() => setConfirm("")}>
                    ביטול
                  </Btn>
                </span>
              ) : (
                <Btn variant="quiet" className="h-8 px-2 hover:text-accent" aria-label="הסרת העדכון" onClick={() => setConfirm(u.id)}>
                  <Trash2 size={15} />
                </Btn>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
