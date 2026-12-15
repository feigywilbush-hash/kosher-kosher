import { SiteShell } from "@/components/kasher/SiteShell";
import { LegalPage } from "@/components/kasher/legal/LegalPage";
import { useKasherMotion } from "@/hooks/use-kasher-motion";

const Legal = ({ page }: { page: "terms" | "privacy" | "accessibility" }) => {
  useKasherMotion();
  return (
    <SiteShell>
      <LegalPage key={page} page={page} />
    </SiteShell>
  );
};

export default Legal;
