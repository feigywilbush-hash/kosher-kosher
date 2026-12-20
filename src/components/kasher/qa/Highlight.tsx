import { Fragment } from "react";
import { t } from "@/i18n";

const esc = (c: string) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Lets a normalized term match the original text, which may have quotes/geresh between letters. */
const pattern = (t: string) => [...t].map((c) => (c === " " ? "[\\s'\"׳״]+" : esc(c))).join("['\"׳״]?");

export function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{t(text)}</>;
  const re = new RegExp(`(${terms.map(pattern).join("|")})`, "gi");
  const parts = text.split(re);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <mark key={i} className="rounded-[4px] bg-tint px-0.5 text-inherit">
            {t(p)}
          </mark>
        ) : (
          <Fragment key={i}>{t(p)}</Fragment>
        ),
      )}
    </>
  );
}
