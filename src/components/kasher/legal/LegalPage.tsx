import { Fragment, type ReactNode } from "react";
import { pageText } from "@/data/pages";
import { Accent } from "../PageText";
import { SiteLink } from "../SiteLink";
import { t, lang, DEFAULT_LANG } from "@/i18n";

/** **bold** inside a line. */
function inline(s: string): ReactNode {
  return s.split(/\*\*([^*]+)\*\*/).map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <Fragment key={i}>{p}</Fragment>));
}

/** Turns the admin's simple text format into headings, paragraphs and lists. */
function Body({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) {
      const lines = para;
      blocks.push(
        <p key={blocks.length} className="m-0">
          {lines.map((l, i) => (
            <Fragment key={i}>
              {i > 0 && <br />}
              {inline(l)}
            </Fragment>
          ))}
        </p>,
      );
      para = [];
    }
    if (list.length) {
      blocks.push(
        <ul key={blocks.length} className="m-0 flex list-disc flex-col gap-2 ps-6">
          {list.map((l, i) => (
            <li key={i}>{inline(l)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) flush();
    else if (line.startsWith("## ")) {
      flush();
      blocks.push(
        <h2 key={blocks.length} className="mb-0 mt-6 text-[clamp(22px,2vw,28px)] font-bold leading-tight text-ink">
          {line.slice(3)}
        </h2>,
      );
    } else if (/^[-•]\s/.test(line)) {
      if (para.length) flush();
      list.push(line.replace(/^[-•]\s+/, ""));
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return <div className="flex flex-col gap-4 text-[17px] leading-[1.75] text-ink [text-wrap:pretty]">{blocks}</div>;
}

export function LegalPage({ page }: { page: "terms" | "privacy" | "accessibility" }) {
  return (
    <div className="flow-root bg-white pb-16 pt-[clamp(96px,10vw,150px)] cmp:bg-transparent">
      <article className="mx-auto w-[min(100%-40px,820px)]">
        <nav aria-label={t("פירורי לחם")} className="mb-6 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            {t("דף הבית")}
          </SiteLink>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{pageText(page, "title").replace(/\*/g, "")}</span>
        </nav>
        <h1 className="m-0 font-display text-[clamp(52px,7vw,104px)] font-normal leading-[.92]">
          <Accent text={pageText(page, "title")} />
        </h1>
        {pageText(page, "updated") && <p className="mb-0 mt-4 text-sm text-muted">{t("עודכן לאחרונה:")} {pageText(page, "updated")}</p>}
        {/* The legal text is binding in Hebrew only; other languages show it as is, with a note. */}
        {lang !== DEFAULT_LANG && <p className="mb-0 mt-6 rounded-[16px] bg-tint px-4 py-3 text-[15px] leading-[1.6] text-ink">{t("הנוסח המחייב של עמוד זה הוא בעברית, ולכן הוא מוצג כאן בעברית.")}</p>}
        <div
          dir="rtl"
          lang="he"
          className="mt-10 rounded-[28px] bg-white p-[clamp(22px,3.4vw,48px)] text-right cmp:shadow-[0_30px_60px_-40px_rgba(12,23,51,.25)]"
        >
          <Body text={pageText(page, "body")} />
        </div>
      </article>
    </div>
  );
}
