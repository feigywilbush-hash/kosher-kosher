import { useEffect } from "react";
import { t } from "@/i18n";

const SITE = "כשר כשר · ועד רבני אירופה";

/**
 * Gives each page its own browser-tab title (also what Google and screen readers show).
 * noindex: pages that should stay out of search results (not-found, forms, admin).
 */
export function usePageTitle(title?: string, { noindex = false } = {}) {
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `${t(title)} · ${t("כשר כשר")}` : t(SITE);
    let meta: HTMLMetaElement | null = null;
    if (noindex) {
      meta = document.createElement("meta");
      meta.name = "robots";
      meta.content = "noindex";
      document.head.appendChild(meta);
    }
    return () => {
      document.title = prev;
      meta?.remove();
    };
  }, [title, noindex]);
}
