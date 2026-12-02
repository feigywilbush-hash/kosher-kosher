import { SiteShell } from "@/components/kasher/SiteShell";
import { BeitDinIntro } from "@/components/kasher/beit-din/BeitDinIntro";
import { ClaimForm } from "@/components/kasher/beit-din/ClaimForm";
import { MyClaims } from "@/components/kasher/beit-din/MyClaims";
import { useKasherMotion } from "@/hooks/use-kasher-motion";

const BeitDinPage = () => {
  useKasherMotion();
  return (
    <SiteShell>
      {/* On phones the whole page sits on white instead of tinted boxes. */}
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <BeitDinIntro />
        <ClaimForm />
        <MyClaims />
      </div>
    </SiteShell>
  );
};

export default BeitDinPage;
