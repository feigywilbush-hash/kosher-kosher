import { useState, type FormEvent } from "react";
import { FileText } from "lucide-react";

const input =
  "h-14 w-full rounded-[18px] border-[1.5px] border-ink/[.16] bg-white px-[18px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] placeholder:text-[#757575] hover:border-ink/40 focus:border-blue";

function Lookup() {
  const [sent, setSent] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    // TODO: connect to the Beit Din backend (send a sign-in link to the claimant's email).
    setSent(true);
  };

  return (
    <div id="my-claims" data-reveal="0" className="flex scroll-mt-28 flex-col rounded-[28px] bg-paper p-[clamp(22px,2.6vw,40px)]">
      <h2 className="m-0 font-display text-[clamp(40px,3.8vw,64px)] font-normal leading-[.92]">
        התביעות <span className="text-blue">שלי</span>
      </h2>
      <p className="mb-0 mt-3 max-w-[440px] text-[17px] leading-[1.6] text-muted [text-wrap:pretty]">
        מעקב אחרי סטטוס התביעה, השלמת מסמכים, תשלום האגרה והורדת כתב התביעה הרשמי.
      </p>
      {sent ? (
        <p role="status" className="mb-0 mt-8 rounded-[18px] bg-white px-5 py-4 text-[17px] leading-[1.6] cmp:mt-auto">
          <span className="font-bold text-blue">נשלח קישור כניסה.</span> בדקו את תיבת המייל שהזנתם, הקישור יוביל אתכם לתיק.
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-auto flex flex-wrap items-end gap-3 pt-8">
          <div className="flex min-w-[min(100%,240px)] flex-1 flex-col gap-2">
            <label htmlFor="mc-email" className="text-sm font-bold">
              האימייל שאיתו הגשתם
            </label>
            <input id="mc-email" name="email" type="email" required autoComplete="email" dir="ltr" className={`${input} text-right`} />
          </div>
          <button type="submit" className="inline-flex h-14 cursor-pointer items-center gap-2.5 rounded-full border-none bg-ink px-[26px] text-base text-white hover:bg-blue">
            שליחת קישור כניסה <span aria-hidden="true">←</span>
          </button>
        </form>
      )}
    </div>
  );
}

function Rulings() {
  return (
    <div id="rulings" data-reveal="100" className="flex scroll-mt-28 flex-col rounded-[28px] bg-paper p-[clamp(22px,2.6vw,40px)]">
      <h2 className="m-0 font-display text-[clamp(40px,3.8vw,64px)] font-normal leading-[.92]">
        פסקי <span className="text-blue">דין</span>
      </h2>
      <p className="mb-0 mt-3 max-w-[440px] text-[17px] leading-[1.6] text-muted [text-wrap:pretty]">
        פסקי דין נבחרים מתפרסמים כאן בעילום שם, לעיון וללימוד.
      </p>
      {/* TODO: list published rulings (title, topic, date, PDF) once they are provided. */}
      <div className="mt-auto pt-8">
      <div className="flex items-center gap-4 rounded-[18px] border-[1.5px] border-dashed border-ink/20 px-5 py-4">
        <span aria-hidden="true" className="grid h-11 w-11 flex-none place-items-center rounded-full bg-white text-blue">
          <FileText size={20} strokeWidth={2} />
        </span>
        <p className="m-0 text-[15px] leading-[1.5] text-muted">עדיין לא פורסמו פסקי דין. הם יופיעו כאן לאחר פרסומם.</p>
      </div>
      </div>
    </div>
  );
}

export function MyClaims() {
  return (
    <section data-screen-label="My claims and rulings" className="mx-[2.5vw] mt-6 rounded-[32px] bg-white px-[clamp(20px,4.6vw,80px)] py-[clamp(36px,5.4vw,88px)] max-cmp:mx-0 max-cmp:rounded-none max-cmp:py-6">
      <div className="grid grid-cols-1 gap-4 cmp:grid-cols-2">
        <Lookup />
        <Rulings />
      </div>
    </section>
  );
}
