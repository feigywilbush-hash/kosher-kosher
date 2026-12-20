import { t, initialsIn } from "@/i18n";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Rabbi } from "@/data/rabbis";

/** Portrait in a round dashed "seal"; falls back to the rabbi's initials when there is no photo or it fails to load. */
export function RabbiPhoto({ rabbi, dark, size = "md" }: { rabbi: Rabbi; dark?: boolean; size?: "md" | "lg" | "xl" }) {
  const [failed, setFailed] = useState(false);
  const showPhoto = rabbi.photo && !failed;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid flex-none place-items-center rounded-full border-[1.5px] border-dashed",
        size === "xl" ? "h-[184px] w-[184px] cmp:h-[220px] cmp:w-[220px]" : size === "lg" ? "h-[96px] w-[96px]" : "h-[84px] w-[84px]",
        dark ? "border-sky/60" : "border-blue/40",
      )}
    >
      <span
        className={cn(
          "relative grid place-items-center overflow-hidden rounded-full font-display leading-none",
          size === "xl" ? "h-[160px] w-[160px] text-[56px] cmp:h-[192px] cmp:w-[192px] cmp:text-[68px]" : size === "lg" ? "h-[80px] w-[80px] text-[30px]" : "h-[68px] w-[68px] text-[26px]",
          dark ? "bg-sky text-ink" : "bg-white text-blue",
        )}
      >
        {showPhoto ? (
          <img
            src={rabbi.photo}
            alt={t(rabbi.name)}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className={cn(rabbi.face ? "absolute max-w-none" : "h-full w-full object-cover")}
            style={
              rabbi.face && {
                width: `${rabbi.face.zoom * 100}%`,
                height: `${rabbi.face.zoom * 100}%`,
                left: `${50 - rabbi.face.x * rabbi.face.zoom * 100}%`,
                top: `${50 - rabbi.face.y * rabbi.face.zoom * 100}%`,
              } || undefined
            }
          />
        ) : (
          initialsIn(rabbi.name, rabbi.initials)
        )}
      </span>
    </span>
  );
}
