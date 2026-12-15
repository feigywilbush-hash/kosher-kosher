import type { ButtonHTMLAttributes, ReactNode } from "react";
import { safeUrl } from "@/lib/safe-url";
import { cn } from "@/lib/utils";
import { asset } from "@/components/kasher/data";

export const inputCls =
  "h-11 w-full rounded-xl border-[1.5px] border-ink/[.14] bg-white px-3.5 text-[15px] text-ink outline-none transition-[border-color] hover:border-ink/35 focus:border-blue";

type Variant = "primary" | "ghost" | "danger" | "quiet";
const VARIANT: Record<Variant, string> = {
  primary: "bg-blue text-white hover:bg-deep",
  ghost: "border-[1.5px] border-ink/[.16] bg-white text-ink hover:border-ink/40",
  danger: "border-[1.5px] border-accent/30 bg-white text-accent hover:bg-accent hover:text-white",
  quiet: "bg-transparent text-muted hover:bg-ink/[.05] hover:text-ink",
};

export function Btn({ variant = "ghost", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...p}
      className={cn(
        "inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border-0 px-4 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        VARIANT[variant],
        className,
      )}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-[20px] border border-ink/[.08] bg-white", className)}>{children}</div>;
}

export function Badge({ tone = "grey", children }: { tone?: "grey" | "blue" | "red" | "green" | "amber"; children: ReactNode }) {
  const t = {
    grey: "bg-ink/[.06] text-muted",
    blue: "bg-dairy-bg text-blue",
    red: "bg-meat-bg text-meat",
    green: "bg-[#E3F4EA] text-[#1F6B3E]",
    amber: "bg-[#FFF1D6] text-[#8A5A00]",
  }[tone];
  return <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-bold", t)}>{children}</span>;
}

/** Shows an image value: a data: URL, a full URL or a path under public/. */
export const mediaSrc = (v: string) => safeUrl(/^(data:|https?:|blob:)/.test(v) ? v : asset(v));

export function Thumb({ src, className }: { src?: unknown; className?: string }) {
  return typeof src === "string" && src ? (
    <img src={mediaSrc(src)} alt="" loading="lazy" className={cn("h-11 w-11 shrink-0 rounded-lg bg-paper object-cover", className)} />
  ) : (
    <span aria-hidden="true" className={cn("h-11 w-11 shrink-0 rounded-lg bg-paper", className)} />
  );
}

export const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(+d) ? iso : d.toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "numeric" });
};
