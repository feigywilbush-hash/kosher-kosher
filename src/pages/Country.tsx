import { Navigate, useParams } from "react-router-dom";
import { SiteShell } from "@/components/kasher/SiteShell";
import { CountryPage } from "@/components/kasher/world/CountryPage";
import { findDestination } from "@/components/kasher/world/paths";
import type { Destination } from "@/data/destinations";
import { useKasherMotion } from "@/hooks/use-kasher-motion";

/** Keyed per country, so the intro motion replays when moving between countries. */
function Country({ d }: { d: Destination }) {
  useKasherMotion();
  return <CountryPage d={d} />;
}

const CountryRoute = () => {
  const { code } = useParams();
  const d = findDestination(code);
  // An unknown code goes back to the list of destinations.
  if (!d) return <Navigate to="/world" replace />;
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <Country key={d.code} d={d} />
      </div>
    </SiteShell>
  );
};

export default CountryRoute;
