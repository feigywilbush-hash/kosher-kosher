import { SiteShell } from "@/components/kasher/SiteShell";
import { Directory } from "@/components/kasher/restaurants/Directory";
import { JoinCta } from "@/components/kasher/JoinCta";
import { useKasherMotion } from "@/hooks/use-kasher-motion";

const RestaurantsPage = () => {
  useKasherMotion();
  return (
    <SiteShell>
      {/* On phones the whole page sits on white instead of tinted boxes. */}
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <Directory />
        <JoinCta
          className="mx-[2.5vw] mt-6"
          title={
            <>
              בעלי <span className="text-sky">מסעדה?</span>
            </>
          }
          text="ועד רבני אירופה מזמין אתכם להגיש בקשה להצטרפות למערך הכשרות או לבחינת המסעדה והכשרות הקיימת, לצורך קבלת המלצה והופעה באתר."
        />
      </div>
    </SiteShell>
  );
};

export default RestaurantsPage;
