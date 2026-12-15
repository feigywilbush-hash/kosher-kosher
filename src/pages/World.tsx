import { SiteShell } from "@/components/kasher/SiteShell";
import { WorldDirectory } from "@/components/kasher/world/WorldDirectory";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import { usePageTitle } from "@/hooks/use-page-title";

const WorldPage = () => {
  useKasherMotion();
  usePageTitle("כשרות לפי מדינות");
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <WorldDirectory />
      </div>
    </SiteShell>
  );
};

export default WorldPage;
