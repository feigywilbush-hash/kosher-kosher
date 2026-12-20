import { useParams } from "react-router-dom";
import { SiteShell } from "@/components/kasher/SiteShell";
import { RestaurantNotFound } from "@/components/kasher/restaurants/RestaurantDetail";
import { KashrutReport } from "@/components/kasher/restaurants/KashrutReport";
import { findRestaurant } from "@/components/kasher/restaurants/paths";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import { usePageTitle } from "@/hooks/use-page-title";
import { t, tf } from "@/i18n";

/** "Kashrut report" for one restaurant, reached from its page. */
const RestaurantReportPage = () => {
  const { slug } = useParams();
  const r = findRestaurant(slug);
  useKasherMotion();
  usePageTitle(r ? tf("דיווח כשרות · {a}", { a: t(r.name) }) : "המסעדה לא נמצאה", { noindex: true });
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 pt-[72px] cmp:bg-transparent cmp:pb-0">{r ? <KashrutReport r={r} /> : <RestaurantNotFound />}</div>
    </SiteShell>
  );
};

export default RestaurantReportPage;
