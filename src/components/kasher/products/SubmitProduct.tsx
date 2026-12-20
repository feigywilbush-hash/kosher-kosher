import { SubmitProductForm } from "./SubmitProductForm";
import { t } from "@/i18n";

const STEPS = [
  { n: "01", t: "שולחים את המוצר", d: "שם, ברקוד ותמונה של האריזה ורשימת הרכיבים." },
  { n: "02", t: "בדיקת הרבנים", d: "רבני כשר כשר בודקים את הרכיבים, היצרן וסמלי הכשרות." },
  { n: "03", t: "תשובה ועדכון המאגר", d: "במידה והמוצר כשר, הוא יתווסף למאגר לתועלת הכלל." },
];

export function SubmitProduct() {
  return (
    <section
      id="submit-product"
      data-screen-label="Submit product"
      className="mx-[2.5vw] mt-6 scroll-mt-[90px] text-paper cmp:rounded-[32px] cmp:bg-navy cmp:px-[clamp(20px,4.6vw,80px)] cmp:py-[clamp(36px,5.4vw,88px)]"
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-start gap-6 cmp:gap-[clamp(32px,5vw,88px)]">
        <div data-reveal="0" className="flex flex-col rounded-[32px] bg-navy px-5 py-9 cmp:rounded-none cmp:bg-transparent cmp:p-0 dsk:sticky dsk:top-28">
          <h2 className="m-0 font-display text-[clamp(52px,7.4vw,128px)] font-normal leading-[.92]">
            {t("לא מצאתם?")} <span className="text-sky">{t("שלחו לבדיקה")}</span>
          </h2>
          <div className="mt-6 max-w-[480px] text-[clamp(17px,1.3vw,20px)] leading-[1.65] text-mist [text-wrap:pretty]">
            <p className="m-0">{t("מוצר שלא מופיע במאגר עדיין לא נבדק. שלחו לנו את פרטיו ותמונה של האריזה, ורבני כשר כשר יבדקו אותו בשבילכם.")}</p>
          </div>
          <ol className="m-0 mt-[clamp(32px,3.6vw,56px)] list-none border-t border-paper/[.18] p-0">
            {STEPS.map((s) => (
              <li key={s.n} className="grid grid-cols-[44px_minmax(0,1fr)] gap-3.5 border-b border-paper/[.14] px-1 py-[22px]">
                <span className="pt-1 font-body tabular-nums text-[13px] text-sky">{s.n}</span>
                <span className="flex flex-col gap-1.5">
                  <span className="font-body text-[clamp(20px,1.6vw,24px)] font-bold leading-tight text-white">{t(s.t)}</span>
                  <span className="text-base leading-[1.5] text-mist">{t(s.d)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div data-reveal="150" className="rounded-[32px] bg-paper p-[clamp(20px,3vw,44px)] pt-9 text-ink cmp:rounded-[28px] cmp:bg-white cmp:pt-[clamp(20px,3vw,44px)] cmp:shadow-[0_40px_80px_-40px_rgba(5,11,30,.8)]">
          <SubmitProductForm />
        </div>
      </div>
    </section>
  );
}
