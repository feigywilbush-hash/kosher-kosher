import { useState, type FormEvent } from "react";
import { recovery, supabase } from "@/lib/supabase";
import { Btn, inputCls } from "./ui";

/** Shown after a "forgot password" link: sets the new password, then lets the screen continue. */
export function NewPassword({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return setErr("הסיסמה צריכה להכיל לפחות 8 תווים");
    if (pw !== pw2) return setErr("הסיסמאות לא זהות");
    setBusy(true);
    const { error } = await supabase!.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr(error.message);
    recovery.active = false;
    history.replaceState(history.state, "", location.pathname);
    onDone();
  };

  return (
    <main dir="rtl" lang="he" className="grid min-h-screen place-items-center bg-paper p-5 text-ink">
      <form onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-4 rounded-[24px] bg-white p-7 shadow-[0_30px_60px_-40px_rgba(12,23,51,.35)]">
        <h1 className="m-0 text-2xl font-bold">בחירת סיסמה חדשה</h1>
        <label className="flex flex-col gap-1.5 text-[13px] font-bold">
          סיסמה חדשה
          <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required className={inputCls} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-bold">
          שוב, לאימות
          <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required className={inputCls} />
        </label>
        {err && (
          <p role="alert" className="m-0 text-sm font-bold text-accent">
            {err}
          </p>
        )}
        <Btn type="submit" variant="primary" disabled={busy} className="h-12">
          {busy ? "שומר…" : "שמירת הסיסמה"}
        </Btn>
      </form>
    </main>
  );
}
