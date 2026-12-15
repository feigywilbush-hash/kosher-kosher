import { useState } from "react";
import { SiteShell } from "@/components/kasher/SiteShell";
import { QaDirectory } from "@/components/kasher/qa/QaDirectory";
import { AskRabbi, type AskPrefill } from "@/components/kasher/qa/AskRabbi";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import { usePageTitle } from "@/hooks/use-page-title";

const QAPage = () => {
  useKasherMotion();
  usePageTitle("שאלות ותשובות בכשרות");
  // "Ask the rabbi" buttons in the list pre-fill the form below (topic, or the search that found nothing).
  const [prefill, setPrefill] = useState<AskPrefill>({ n: 0 });
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <QaDirectory
          onAsk={(p) => {
            setPrefill((o) => ({ ...p, n: o.n + 1 }));
            requestAnimationFrame(() => {
              document.getElementById("ask")?.scrollIntoView({ behavior: "smooth", block: "start" });
              window.setTimeout(() => document.querySelector<HTMLTextAreaElement>("#ask textarea")?.focus({ preventScroll: true }), 600);
            });
          }}
        />
        <AskRabbi prefill={prefill} />
      </div>
    </SiteShell>
  );
};

export default QAPage;
