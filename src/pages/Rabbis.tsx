import { SiteShell } from "@/components/kasher/SiteShell";
import { RabbisDirectory } from "@/components/kasher/rabbis/RabbisDirectory";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import { usePageTitle } from "@/hooks/use-page-title";

const RabbisPage = () => {
  useKasherMotion();
  usePageTitle("רבני כשר כשר");
  return (
    <SiteShell>
      {/* On phones the whole page sits on white instead of tinted boxes. */}
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <RabbisDirectory />
      </div>
    </SiteShell>
  );
};

export default RabbisPage;
