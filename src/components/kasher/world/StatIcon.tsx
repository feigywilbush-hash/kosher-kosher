import { cn } from "@/lib/utils";

/**
 * Small animated icons for the country page's section switcher, drawn in the same
 * line style as the home hero's quick-link strip. Colour follows currentColor, so the
 * card's hover (ink background) flips them from blue to sky.
 */
export function StatIcon({ kind }: { kind: "restaurants" | "products" | "supermarkets" }) {
  return (
    <span
      aria-hidden="true"
      className="relative grid h-10 w-10 flex-none place-items-center overflow-hidden rounded-xl bg-blue/[.1] text-blue transition-colors duration-[250ms] group-hover:bg-sky/[.14] group-hover:text-sky cmp:h-12 cmp:w-12"
    >
      {kind === "restaurants" && (
        // Serving cloche: the lid tips open, steam slips out.
        <span className="relative h-6 w-7 cmp:scale-[1.2]">
          {[10, 15].map((l, i) => (
            <span key={l} className="kk-puff absolute top-[9px] h-[5px] w-0.5 rounded-sm bg-current" style={{ left: l, animationDelay: `${i * 140}ms` }} />
          ))}
          <span className="kk-lid absolute inset-x-0 bottom-[3px] top-0 origin-[3px_100%]">
            <span className="absolute left-1/2 top-[3px] -ml-[2.5px] h-[5px] w-[5px] rounded-full bg-current" />
            <span className="absolute bottom-0 left-[3px] right-[3px] h-[11px] rounded-t-full border-[1.6px] border-b-0 border-current" />
          </span>
          <span className="absolute bottom-[1.5px] left-0 right-0 h-[1.6px] rounded-sm bg-current" />
        </span>
      )}
      {kind === "products" && (
        // Basket: products drop in one after another.
        <span className="relative h-6 w-7 cmp:scale-[1.2]">
          <span className="kk-drop absolute left-[7px] top-0 h-[6px] w-[5px] rounded-[1.5px] bg-current" />
          <span className="kk-drop absolute left-[14px] top-0 h-[5px] w-[5px] rounded-full bg-[#FF6B4E]" style={{ animationDelay: "700ms" }} />
          <span className="absolute bottom-[10px] left-[6px] right-[6px] h-[8px] rounded-t-full border-[1.4px] border-b-0 border-current" />
          <span className="absolute bottom-[10px] left-0 right-0 h-[1.6px] rounded-sm bg-current" />
          <span className="absolute bottom-0 left-[2.5px] right-[2.5px] h-[10px] rounded-b-[5px] border-[1.6px] border-t-0 border-current" />
          <span className="absolute bottom-[2px] left-[9px] top-[16px] w-[1.4px] bg-current opacity-60" />
          <span className="absolute bottom-[2px] right-[9px] top-[16px] w-[1.4px] bg-current opacity-60" />
        </span>
      )}
      {kind === "supermarkets" && (
        // Storefront: the awning flutters and the "open" light blinks.
        <span className="relative h-6 w-7 cmp:scale-[1.2]">
          <span className="kk-awning absolute left-0 right-0 top-[2px] flex h-[7px] origin-top overflow-hidden rounded-t-[3px] border-[1.4px] border-current">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={cn("flex-1", i % 2 === 0 && "bg-current")} />
            ))}
          </span>
          <span className="absolute bottom-[1px] left-[2px] right-[2px] top-[9px] border-[1.6px] border-t-0 border-current" />
          <span className="absolute bottom-[1px] left-[5px] h-[8px] w-[6px] rounded-t-[2px] border-[1.4px] border-b-0 border-current" />
          <span className="kk-open absolute right-[6px] top-[12px] h-[4px] w-[6px] rounded-[1px] bg-[#FF6B4E]" />
        </span>
      )}
    </span>
  );
}
