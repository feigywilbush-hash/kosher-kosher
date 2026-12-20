import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SiteLink } from "./SiteLink";
import { t } from "@/i18n";

/** Dark band that sends business owners to the "join kosher supervision" page (/join). */
export function JoinCta({ title, text, cta = "הצטרפות להשגחה", className }: { title: ReactNode; text: ReactNode; cta?: string; className?: string }) {
  return (
    <div
      data-reveal="0"
      className={cn(
        "relative grid items-center gap-6 overflow-hidden rounded-[28px] bg-ink px-[clamp(22px,4vw,64px)] py-[clamp(32px,4vw,64px)] text-paper cmp:grid-cols-[1fr_auto]",
        className,
      )}
    >
      <div aria-hidden="true" className="pointer-events-none absolute -end-[10%] -top-[60%] aspect-square w-[min(60vw,560px)] rounded-full border border-dashed border-sky/25" />
      <div className="relative">
        <h2 className="m-0 font-display text-[clamp(38px,4.4vw,72px)] font-normal leading-[.95] [text-wrap:balance]">{t(title)}</h2>
        <p className="mb-0 mt-4 max-w-[560px] text-[17px] leading-[1.6] text-mist [text-wrap:pretty]">{t(text)}</p>
      </div>
      <SiteLink
        to="/join"
        className="relative inline-flex h-[52px] w-fit items-center gap-2.5 whitespace-nowrap rounded-full bg-accent px-[26px] font-bold text-white hover:bg-accent-hover hover:text-white"
      >
        <span className="font-normal">{t(cta)}</span> <span aria-hidden="true">{t("←")}</span>
      </SiteLink>
    </div>
  );
}
