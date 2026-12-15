import { cn } from "@/lib/utils";

/** Ring-kaf symbol: a ring that opens to the left (כ) around an inner disc with a red dot. */
export function LogoMark({ className, inner = "fill-accent" }: { className?: string; inner?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={cn("flex-none", className)}>
      <path d="M14.05 32.47A40 40 0 1 1 14.05 67.53" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
      <circle cx="50" cy="50" r="25" fill="currentColor" />
      <circle cx="50" cy="50" r="9" className={inner} />
    </svg>
  );
}
