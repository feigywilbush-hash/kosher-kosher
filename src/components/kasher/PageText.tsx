import { Fragment } from "react";
import { pageText } from "@/data/pages";

/** A title with its *accent* words coloured (default: the site's blue). */
export function Accent({ text, className = "text-blue" }: { text: string; className?: string }) {
  const parts = text.split(/\*([^*]+)\*/);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <span key={i} className={className}>
            {p}
          </span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

/** Plain text with its line breaks kept. */
export function Lines({ text, brClassName }: { text: string; brClassName?: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((l, i) => (
        <Fragment key={i}>
          {i > 0 && <br className={brClassName} />}
          {l}
        </Fragment>
      ))}
    </>
  );
}

/** Title of a page field, with accents. */
export const PageTitle = ({ page, k = "title", accent }: { page: string; k?: string; accent?: string }) => <Accent text={pageText(page, k)} className={accent} />;
