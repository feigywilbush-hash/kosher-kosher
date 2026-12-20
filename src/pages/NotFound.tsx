import { Link } from "react-router-dom";
import { SiteShell } from "@/components/kasher/SiteShell";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import { usePageTitle } from "@/hooks/use-page-title";
import { t } from "@/i18n";

const LINKS = [
  { to: "/", label: "לדף הבית" },
  { to: "/restaurants", label: "מסעדות" },
  { to: "/products", label: "מוצרים" },
  { to: "/world", label: "כשרות לפי מדינות" },
];

/** Any address that isn't a page of the site (a typo, an old link). */
const NotFoundPage = () => {
  useKasherMotion();
  usePageTitle("העמוד לא נמצא", { noindex: true });
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <section className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
          <div className="bg-white px-[clamp(20px,4.6vw,80px)] py-[clamp(64px,9vw,140px)] text-center cmp:rounded-[32px]">
            <h1 className="m-0 font-display text-[clamp(48px,6vw,96px)] font-normal leading-[.95]">
              <span className="block overflow-hidden pb-[.06em]">
                <span data-line className="block">
                  {t("העמוד")} <span className="text-blue">{t("לא נמצא")}</span>
                </span>
              </span>
            </h1>
            <p data-hero-in="100" className="mx-auto mb-0 mt-5 max-w-[460px] text-lg leading-[1.6] text-muted">
              {t("ייתכן שהקישור שגוי או שהעמוד הועבר. אפשר להמשיך מכאן:")}
            </p>
            <div data-hero-in="200" className="mt-8 flex flex-wrap justify-center gap-3">
              {LINKS.map((l, i) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className={
                    i === 0
                      ? "inline-flex h-[52px] items-center gap-2.5 rounded-full bg-ink px-[26px] text-base text-white hover:bg-blue hover:text-white"
                      : "inline-flex h-[52px] items-center rounded-full border border-ink/20 px-[26px] text-base text-ink hover:border-blue hover:text-blue"
                  }
                >
                  {t(l.label)}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </SiteShell>
  );
};

export default NotFoundPage;
