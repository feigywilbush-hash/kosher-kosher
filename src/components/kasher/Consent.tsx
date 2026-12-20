import { cn } from "@/lib/utils";
import { SiteLink } from "./SiteLink";
import { t } from "@/i18n";

/**
 * Required, unchecked consent at the end of every form that collects personal details
 * (the privacy notice the law asks for at the point of collection).
 */
export function Consent({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <label className={cn("col-span-full flex cursor-pointer items-start gap-3 text-[15px] leading-[1.55]", dark ? "text-mist" : "text-ink", className)}>
      <input type="checkbox" name="consent" value="yes" required className="mt-0.5 h-5 w-5 flex-none cursor-pointer accent-[hsl(var(--blue))]" />
      <span>
        {t("אני מסכים/ה שהפרטים שמסרתי יישמרו וישמשו את ועד רבני אירופה לטיפול בפנייה ולחזרה אליי, לפי")}{" "}
        <SiteLink to="/privacy" target="_blank" className={cn("underline underline-offset-4", dark ? "text-sky hover:text-white" : "text-blue hover:text-accent")}>
          {t("מדיניות הפרטיות")}
        </SiteLink>
        .
      </span>
    </label>
  );
}
