import { SiteShell } from "@/components/kasher/SiteShell";
import { KashrutUpdates } from "@/components/kasher/updates/KashrutUpdates";
import { useKasherMotion } from "@/hooks/use-kasher-motion";

const KashrutUpdatesPage = () => {
  useKasherMotion();
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <KashrutUpdates />
      </div>
    </SiteShell>
  );
};

export default KashrutUpdatesPage;
