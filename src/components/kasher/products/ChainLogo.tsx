import { useState } from "react";
import { asset } from "../data";
import type { SupermarketChain } from "@/data/supermarkets";
import { t, tf } from "@/i18n";

/** The chain's logo in a white tile; falls back to its name in the same tile when there is no logo or it fails to load. */
export function ChainLogo({ chain, className = "" }: { chain: SupermarketChain; className?: string }) {
  const [failed, setFailed] = useState(false);
  const src = chain.logo && !failed ? (/^https?:/.test(chain.logo) ? chain.logo : asset(chain.logo)) : null;
  return (
    <span className={`grid h-[60px] w-[116px] flex-none place-items-center overflow-hidden rounded-[18px] border border-ink/[.08] bg-white px-3 ${className}`}>
      {src ? (
        <img src={src} alt={tf("הלוגו של {a}", { a: t(chain.name) })} loading="lazy" decoding="async" onError={() => setFailed(true)} className="max-h-[30px] max-w-[82%] object-contain" />
      ) : (
        <span aria-hidden="true" dir="ltr" className="font-display text-[28px] leading-none text-ink">
          {t(chain.name)}
        </span>
      )}
    </span>
  );
}
