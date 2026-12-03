import { SiteShell } from "@/components/kasher/SiteShell";
import { AddRestaurant } from "@/components/kasher/restaurants/AddRestaurant";
import { useKasherMotion } from "@/hooks/use-kasher-motion";

/** "Join kosher supervision": the request form for restaurant and business owners. */
const JoinPage = () => {
  useKasherMotion();
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 pt-[72px] cmp:bg-transparent cmp:pb-0">
        <AddRestaurant />
      </div>
    </SiteShell>
  );
};

export default JoinPage;
