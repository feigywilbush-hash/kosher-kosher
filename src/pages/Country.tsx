import { Link, useParams } from "react-router-dom";
import { SiteShell } from "@/components/kasher/SiteShell";
import { CountryPage } from "@/components/kasher/world/CountryPage";
import { findCity, findDestination } from "@/components/kasher/world/paths";
import type { Destination } from "@/data/destinations";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import { usePageTitle } from "@/hooks/use-page-title";
import { t, tf, T } from "@/i18n";

/** Keyed per country, so the intro motion replays when moving between countries. */
function Country({ d, city }: { d: Destination; city?: string }) {
  useKasherMotion();
  return <CountryPage d={d} initialCity={city} />;
}

/** An unknown country code says so (instead of silently jumping to the list), with a way back. */
function CountryNotFound() {
  useKasherMotion();
  return (
    <section className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] py-[clamp(64px,9vw,140px)] text-center cmp:rounded-[32px]">
        <h1 className="m-0 font-display text-[clamp(48px,6vw,96px)] font-normal leading-[.95]">
          <span className="block overflow-hidden pb-[.06em]">
            <span data-line className="block">
              {t("היעד")} <span className="text-blue">{t("לא נמצא")}</span>
            </span>
          </span>
        </h1>
        <p data-hero-in="100" className="mx-auto mb-0 mt-5 max-w-[460px] text-lg leading-[1.6] text-muted">
          {t("ייתכן שהקישור שגוי. כל היעדים שבהשגחת הוועד מופיעים ברשימה.")}
        </p>
        <Link
          data-hero-in="200"
          to="/world"
          className="mt-8 inline-flex h-[52px] items-center gap-2.5 rounded-full bg-ink px-[26px] text-base text-white hover:bg-blue hover:text-white"
        >
          {t("לכל היעדים")} <span aria-hidden="true">{t("←")}</span>
        </Link>
      </div>
    </section>
  );
}

const CountryRoute = () => {
  const { code, city: cityParam } = useParams();
  const d = findDestination(code);
  const city = d && cityParam ? findCity(d, cityParam) : undefined;
  const missing = !d || (!!cityParam && !city);
  usePageTitle(
    missing ? "היעד לא נמצא" : city ? tf("מסעדות כשרות ב{a}, {b}", { a: t(city.name), in: T.at(city.name), b: t(d.name) }) : tf("כשרות ב{a}: מסעדות, מוצרים וסופרים", { a: t(d.name), in: T.at(d.name) }),
    { noindex: missing },
  );
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">{d && !missing ? <Country key={d.code + (city?.name ?? "")} d={d} city={city?.name} /> : <CountryNotFound />}</div>
    </SiteShell>
  );
};

export default CountryRoute;
