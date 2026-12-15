import { SiteShell } from "@/components/kasher/SiteShell";
import { LegalPage } from "@/components/kasher/legal/LegalPage";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import { usePageTitle } from "@/hooks/use-page-title";

const TITLES = { terms: "תקנון ותנאי שימוש", privacy: "מדיניות פרטיות", accessibility: "הצהרת נגישות" } as const;

const Legal = ({ page }: { page: "terms" | "privacy" | "accessibility" }) => {
  useKasherMotion();
  usePageTitle(TITLES[page]);
  return (
    <SiteShell>
      <LegalPage key={page} page={page} />
    </SiteShell>
  );
};

export default Legal;
