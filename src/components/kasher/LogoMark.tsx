import { useId } from "react";
import { cn } from "@/lib/utils";

/** Ring-kaf symbol: a solid disc cut by a ring that opens to the left (כ), with a red dot at its heart. */
export function LogoMark({ className, inner = "fill-accent" }: { className?: string; inner?: string }) {
  const mask = `kk-ring-${useId().replace(/:/g, "")}`;
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={cn("flex-none", className)}>
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <rect width="100" height="100" fill="#fff" />
          <path d="M23.93 37.29A29 29 0 1 1 23.93 62.71" fill="none" stroke="#000" strokeWidth="8" strokeLinecap="round" />
        </mask>
      </defs>
      <circle cx="50" cy="50" r="46" fill="currentColor" mask={`url(#${mask})`} />
      <circle cx="50" cy="50" r="8" className={inner} />
    </svg>
  );
}
