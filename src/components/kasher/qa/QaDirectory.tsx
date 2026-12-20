import { useEffect, useMemo, useState } from "react";
import { Lines, PageTitle } from "../PageText";
import { pageText } from "@/data/pages";
import { ZoomIn } from "lucide-react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { QA, QA_TOPICS, type QaItem, type QaTopic } from "@/data/qa";
import { SiteLink } from "../SiteLink";
import { FilterSelect } from "../restaurants/FilterSelect";
import { Pagination } from "../products/Pagination";
import { Highlight } from "./Highlight";
import { MediaViewer } from "../MediaViewer";
import { asset } from "../data";
import { highlightTerms, searchQa } from "./search";
import { t, tf } from "@/i18n";

const ALL = "הכל";
type TopicOpt = typeof ALL | QaTopic;
const PER = 10;
const dateFmt = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" });
const TOPIC_ORDER = new Map<string, number>(QA_TOPICS.map((t, i) => [t, i]));
const TOPICS = QA_TOPICS.filter((t) => QA.some((x) => x.topic === t));

/** Small picture at the start (right) of the answer; a click opens it full size. */
function AnswerImage({ src, q }: { src: string; q: string }) {
  const [open, setOpen] = useState(false);
  const url = /^(https?:|data:)/.test(src) ? src : asset(src.replace(/^\//, ""));
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("הגדלת התמונה")}
        className="group relative block w-[140px] flex-none cursor-zoom-in overflow-hidden rounded-[16px] border-0 bg-white p-0 cmp:w-[160px]"
      >
        <img src={url} alt="" loading="lazy" decoding="async" className="block aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
        <span aria-hidden="true" className="absolute bottom-2 end-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-ink shadow">
          <ZoomIn size={16} strokeWidth={2} />
        </span>
      </button>
      {open && <MediaViewer media={{ title: "", image: url }} onClose={() => setOpen(false)} />}
    </>
  );
}

function QaRow({ item, open, onToggle, terms }: { item: QaItem; open: boolean; onToggle: () => void; terms: string[] }) {
  const panel = `qa-a-${item.id}`;
  return (
    <li id={`q-${item.id}`} className="scroll-mt-28 border-b border-ink/[.12]">
      <h3 className="m-0 font-body text-[length:inherit] font-normal">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panel}
          className={cn(
            "group grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_14px] items-center gap-x-3.5 gap-y-1 border-none bg-transparent px-1 py-[22px] text-start text-[clamp(17px,1.35vw,21px)] leading-[1.45] transition-colors duration-[250ms] hover:text-ink cmp:grid-cols-[190px_minmax(0,1fr)_14px]",
            open ? "text-ink" : "text-muted",
          )}
        >
          <span className="col-span-2 text-blue cmp:col-span-1">{t(item.topic)}</span>
          <span className="[text-wrap:pretty]">
            <Highlight text={t(item.q)} terms={terms} />
          </span>
          <span aria-hidden="true" className={cn("h-2.5 w-2.5 rounded-full transition-[background] duration-[250ms]", open ? "bg-accent" : "bg-ink/[.18]")} />
        </button>
      </h3>
      <div id={panel} role="region" hidden={!open} className="pb-[clamp(20px,2vw,32px)]">
        <div className="rounded-[22px] bg-paper px-[clamp(22px,3vw,52px)] py-[clamp(22px,2.6vw,40px)]">
          <div className="mb-1.5 text-[14px] tabular-nums text-muted">{dateFmt.format(new Date(item.date))}</div>
          <div className="mb-3.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[clamp(19px,1.5vw,22px)] font-bold text-blue">{!item.reviewer ? t("תשובת הרב") : item.reviewer.startsWith("הרב") ? tf("תשובת {a}", { a: t(item.reviewer) }) : tf("תשובת הרב: {a}", { a: t(item.reviewer) })}</span>
          </div>
          <div className={cn(item.image && "flex flex-col gap-5 cmp:flex-row cmp:items-start cmp:gap-7")}>
            {item.image && <AnswerImage src={item.image} q={item.q} />}
            <p className="m-0 min-w-0 flex-1 whitespace-pre-line text-[clamp(18px,1.3vw,20px)] leading-[1.75] text-ink [text-wrap:pretty]">
              <Highlight text={t(item.a)} terms={terms} />
            </p>
          </div>
        </div>
      </div>
    </li>
  );
}

export function QaDirectory({ onAsk }: { onAsk: (prefill: { topic?: QaTopic; question?: string }) => void }) {
  const [rq, setRq] = useState(() => (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("q") ?? "" : ""));
  const [topic, setTopic] = useState<TopicOpt>(ALL);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);

  const q = rq.trim();
  const hits = useMemo(() => searchQa(q), [q]);
  const terms = useMemo(() => highlightTerms(q), [q]);
  const filtered = useMemo(() => {
    const list = hits.filter((h) => topic === ALL || h.item.topic === topic);
    const byDate = (a: QaItem, b: QaItem) => b.date.localeCompare(a.date);
    return list
      .sort((a, b) =>
        b.score - a.score || TOPIC_ORDER.get(a.item.topic)! - TOPIC_ORDER.get(b.item.topic)! || byDate(a.item, b.item),
      )
      .map((h) => h.item);
  }, [hits, topic]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER));
  const cur = Math.min(page, totalPages);
  const shown = filtered.slice((cur - 1) * PER, cur * PER);

  // A single search result opens by itself, until the visitor opens or closes a row ("" = closed on purpose).
  const autoOpen = q && filtered.length === 1 ? filtered[0].id : null;
  const isOpen = (id: string) => openId === id || (openId === null && autoOpen === id);
  const onQuery = (v: string) => {
    setRq(v);
    setPage(1);
    setOpenId(null);
  };

  // #q-<id> deep links (from "copy link") open and scroll to that question.
  useEffect(() => {
    const id = window.location.hash.match(/^#q-(.+)$/)?.[1];
    const i = id ? filtered.findIndex((x) => x.id === id) : -1;
    if (i < 0) return;
    setOpenId(id!);
    setPage(Math.floor(i / PER) + 1);
    window.setTimeout(() => document.getElementById(`q-${id}`)?.scrollIntoView({ block: "start" }), 80);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const withReset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };
  const reset = () => {
    setRq("");
    setTopic(ALL);
    setPage(1);
  };
  const filtersOn = !!q || topic !== ALL;
  const topicCount = (t: TopicOpt) => hits.filter((h) => t === ALL || h.item.topic === t).length;

  return (
    <section id="qa-list" data-screen-label="Q&A directory" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,7vw,112px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
        <nav aria-label={t("פירורי לחם")} data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            {t("דף הבית")}
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            {t("שאלות ותשובות")}
          </span>
        </nav>

        <div className="mt-[clamp(28px,4vw,64px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <h1 className="m-0 font-display text-[clamp(68px,11vw,196px)] font-normal leading-[.86]">
            <span className="block overflow-hidden pb-[.06em]">
              <span data-line className="block">
                <PageTitle page="qa" />
              </span>
            </span>
          </h1>
          <div data-hero-in="100" className="w-[min(100%,420px)] dsk:mb-[calc(clamp(68px,11vw,196px)*0.107-11px)]">
            <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">
              <Lines text={pageText("qa", "intro")} />{" "}
              <a href="#ask" className="text-blue underline underline-offset-4 hover:text-accent">
                {pageText("qa", "askLink")}
              </a>
              .
            </p>
          </div>
        </div>

        {/* Search + filters: one row on desktop, same order and look as the restaurants and products directories. */}
        <div data-hero-in="200" className="-mx-[calc(20px-2.5vw)] mt-[clamp(40px,4.4vw,72px)] flex flex-wrap items-center gap-3 rounded-[24px] bg-paper p-[clamp(12px,1.4vw,20px)] cmp:mx-0">
          <div className="relative min-w-[min(100%,240px)] flex-1">
            <label htmlFor="qa-q" className="sr-only">
              {t("חיפוש שאלה")}
            </label>
            <Search size={20} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute start-5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="qa-q"
              type="search"
              value={rq}
              onChange={(e) => onQuery(e.target.value)}
              placeholder={t("מה רציתם לשאול? למשל: יין נסך")}
              autoComplete="off"
              enterKeyHint="search"
              className="h-14 w-full rounded-full border-[1.5px] border-transparent bg-white pe-12 ps-[52px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] focus:border-blue [&::-webkit-search-cancel-button]:hidden"
            />
            {rq && (
              <button
                type="button"
                onClick={() => onQuery("")}
                aria-label={t("ניקוי החיפוש")}
                className="absolute end-3 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-none bg-paper text-ink hover:bg-ink hover:text-white"
              >
                <X size={16} strokeWidth={2} />
              </button>
            )}
          </div>
          <FilterSelect<TopicOpt>
            label={t("נושא:")}
            value={topic}
            onChange={withReset(setTopic)}
            options={([ALL, ...TOPICS] as TopicOpt[]).map((t) => ({ value: t, label: t === ALL ? "כל הנושאים" : t, count: topicCount(t) }))}
            className="min-w-[220px] flex-1 cmp:flex-none"
          />
        </div>

        <div id="qa-results" className="mt-6 flex scroll-mt-28 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="sr-only">{t("רשימת השאלות")}</h2>
          <p aria-live="polite" className="sr-only">
            <span className="font-body tabular-nums text-ink">{filtered.length}</span> {t("שאלות")} {filtersOn ? t("נמצאו") : t("במאגר")}
          </p>
          {filtersOn && filtered.length > 0 && (
            <button type="button" onClick={reset} className="cursor-pointer border-none bg-transparent p-0 text-[15px] text-blue underline underline-offset-4 hover:text-accent">
              {t("ניקוי הסינון")}
            </button>
          )}
        </div>

        {filtered.length > 0 ? (
          <ol className="m-0 mt-4 list-none border-t border-ink/[.16] p-0">
            {shown.map((item) => (
              <QaRow
                key={item.id}
                item={item}
                terms={terms}
                open={isOpen(item.id)}
                onToggle={() => setOpenId(isOpen(item.id) ? "" : item.id)}
              />
            ))}
          </ol>
        ) : (
          <div className="-mx-[calc(20px-2.5vw)] mt-4 rounded-[28px] bg-paper p-[clamp(20px,3vw,44px)] cmp:mx-0">
            <div className="font-display text-[clamp(36px,3.6vw,56px)] leading-[.95]">
              {q ? (
                <>
                  {t("עוד לא נשאלנו על")} <span className="text-blue">{t("״")}{t(q)}{t("״")}</span>
                </>
              ) : (
                t("אין שאלות בנושא הזה")
              )}
            </div>
            <p className="mb-0 mt-4 max-w-[480px] text-[17px] leading-[1.6] text-muted">{t("שלחו את השאלה לרבני הוועד, והתשובה תגיע אליכם אישית.")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onAsk({ topic: topic === ALL ? undefined : topic, question: q })}
                className="inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full border-none bg-accent px-[22px] font-normal text-white hover:bg-accent-hover"
              >
                {t("שליחת השאלה לרב")} <span aria-hidden="true">{t("←")}</span>
              </button>
              <button type="button" onClick={reset} className="h-12 cursor-pointer rounded-full border-[1.5px] border-ink bg-transparent px-[22px] font-bold hover:bg-ink hover:text-white">
                {t("ניקוי הסינון")}
              </button>
            </div>
          </div>
        )}

        <Pagination
          page={cur}
          total={totalPages}
          label={t("מעבר בין עמודי השאלות")}
          compact
          onChange={(n) => {
            setPage(n);
            document.getElementById("qa-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      </div>
    </section>
  );
}
