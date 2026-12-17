import { useParams } from "react-router-dom";
import { SiteShell } from "@/components/kasher/SiteShell";
import { RabbiDetail, RabbiNotFound } from "@/components/kasher/rabbis/RabbiDetail";
import { findRabbi } from "@/data/rabbis";
import { usePageTitle } from "@/hooks/use-page-title";

const RabbiPage = () => {
  const { id } = useParams();
  const r = findRabbi(id);
  usePageTitle(r ? r.name : "העמוד לא נמצא", { noindex: !r });
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        {/* Keyed so the intro motion replays when moving between rabbis. */}
        {r ? <RabbiDetail key={r.id} r={r} /> : <RabbiNotFound />}
      </div>
    </SiteShell>
  );
};

export default RabbiPage;
