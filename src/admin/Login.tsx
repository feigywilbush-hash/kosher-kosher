import { useState, type FormEvent } from "react";
import { LogoMark } from "@/components/kasher/LogoMark";
import type { ContentStore } from "./store";

type Auth = Pick<ContentStore, "signIn" | "signUp" | "resetPassword" | "signOut">;
import { Btn, inputCls } from "./ui";

export function Login({ store, denied, subtitle = "כניסה לניהול האתר", deniedText = "עוד לא קיבל/ה הרשאת ניהול. מנהל/ת האתר צריך/ה להוסיף אותך." }: { store: Auth; denied?: string; subtitle?: string; deniedText?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [signup, setSignup] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      if (signup) {
        if (password.length < 8) throw new Error("סיסמה של 8 תווים לפחות");
        await store.signUp!(email.trim(), password);
        setNote("נרשמת. אם נשלח אלייך מייל אישור, לחצי עליו. אחר כך מנהל/ת האתר צריך/ה לתת לך הרשאה.");
        setSignup(false);
      } else await store.signIn!(email.trim(), password);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "הכניסה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!email.trim()) return setErr("כתבו קודם את האימייל");
    try {
      await store.resetPassword!(email.trim());
      setNote("שלחנו קישור לאיפוס הסיסמה למייל");
    } catch (x) {
      setErr(x instanceof Error ? x.message : "השליחה נכשלה");
    }
  };

  return (
    <div dir="rtl" lang="he" className="grid min-h-screen place-items-center bg-paper p-5 text-ink">
      <form onSubmit={submit} className="flex w-full max-w-[380px] flex-col gap-4 rounded-[24px] bg-white p-8 shadow-[0_30px_60px_-30px_rgba(12,23,51,.35)]">
        <div className="mb-2 flex items-center gap-2">
          <LogoMark className="h-10 w-10 text-deep" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[26px]">
              כשר <span className="text-blue">כשר</span>
            </span>
            <span className="mt-0.5 text-xs text-muted">{subtitle}</span>
          </span>
        </div>
        {denied && (
          <div role="alert" className="rounded-xl bg-meat-bg p-4 text-sm text-meat">
            <b>{denied}</b> מחובר/ת, אבל {deniedText}
            <button type="button" onClick={store.signOut} className="mt-2 block cursor-pointer border-0 bg-transparent p-0 font-bold text-meat underline">
              יציאה
            </button>
          </div>
        )}
        <label className="flex flex-col gap-1.5 text-[13px] font-bold">
          אימייל
          <input type="email" required autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls + " text-right"} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-bold">
          סיסמה
          <input type="password" required autoComplete={signup ? "new-password" : "current-password"} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls + " text-right"} />
        </label>
        {err && <p role="alert" className="m-0 text-sm font-bold text-accent">{err}</p>}
        {note && <p role="status" className="m-0 text-sm text-blue">{note}</p>}
        <Btn type="submit" variant="primary" className="h-12" disabled={busy}>
          {busy ? "רגע…" : signup ? "יצירת חשבון" : "כניסה"}
        </Btn>
        <div className="flex justify-between">
          <button type="button" onClick={forgot} className="cursor-pointer border-0 bg-transparent text-sm text-muted hover:text-blue">
            שכחתי סיסמה
          </button>
          {store.signUp && (
            <button type="button" onClick={() => setSignup(!signup)} className="cursor-pointer border-0 bg-transparent text-sm text-muted hover:text-blue">
              {signup ? "יש לי חשבון" : "יצירת חשבון"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
