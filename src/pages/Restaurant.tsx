import { useParams } from "react-router-dom";
import { SiteShell } from "@/components/kasher/SiteShell";
import { RestaurantDetail, RestaurantNotFound } from "@/components/kasher/restaurants/RestaurantDetail";
import { findRestaurant } from "@/components/kasher/restaurants/paths";
import { usePageTitle } from "@/hooks/use-page-title";

const RestaurantPage = () => {
  const { slug } = useParams();
  const r = findRestaurant(slug);
  usePageTitle(r ? `${r.name} · ${r.city} · מסעדות כשרות` : "המסעדה לא נמצאה", { noindex: !r });
  return (
    <SiteShell>
      {/* Room at the bottom on phones for the sticky action bar. */}
      <div className="flow-root bg-white pb-24 cmp:bg-transparent cmp:pb-0">
        {/* Keyed so the intro motion replays when moving between restaurants. */}
        {r ? <RestaurantDetail key={r.id} r={r} /> : <RestaurantNotFound />}
      </div>
    </SiteShell>
  );
};

export default RestaurantPage;
