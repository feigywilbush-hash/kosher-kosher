import { useSearchParams } from "react-router-dom";
import { SiteShell } from "@/components/kasher/SiteShell";
import { SuggestPlace } from "@/components/kasher/suggest/SuggestPlace";

/** /suggest?type=hotel or ?type=supermarket: visitors suggest a place; it reaches the admin as a request. */
const SuggestPage = () => {
  const [params] = useSearchParams();
  const kind = params.get("type") === "supermarket" ? "supermarket" : "hotel";
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 pt-[72px] cmp:bg-transparent cmp:pb-0">
        <SuggestPlace key={kind} kind={kind} />
      </div>
    </SiteShell>
  );
};

export default SuggestPage;
