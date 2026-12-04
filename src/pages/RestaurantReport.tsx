import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { SiteShell } from "@/components/kasher/SiteShell";
import { RestaurantNotFound } from "@/components/kasher/restaurants/RestaurantDetail";
import { KashrutReport } from "@/components/kasher/restaurants/KashrutReport";
import { findRestaurant } from "@/components/kasher/restaurants/paths";
import { useKasherMotion } from "@/hooks/use-kasher-motion";

/** "Kashrut report" for one restaurant, reached from its page. */
const RestaurantReportPage = () => {
  const { slug } = useParams();
  const r = findRestaurant(slug);
  useKasherMotion();
  useEffect(() => {
    if (r) document.title = `דיווח כשרות · ${r.name} · כשר כשר`;
  }, [r]);
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 pt-[72px] cmp:bg-transparent cmp:pb-0">{r ? <KashrutReport r={r} /> : <RestaurantNotFound />}</div>
    </SiteShell>
  );
};

export default RestaurantReportPage;
