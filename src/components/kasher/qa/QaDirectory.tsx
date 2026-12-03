import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { QA, QA_TOPICS, type QaItem, type QaTopic } from "@/data/qa";
import { SiteLink } from "../SiteLink";
import { FilterSelect } from "../restaurants/FilterSelect";
import { Pagination } from "../products/Pagination";
import { Highlight } from "./Highlight";
import { highlightTerms, searchQa } from "./search";

const ALL = "הכל";
type TopicOpt = typeof ALL | QaTopic;
type Sort = "relevant" | "new";
const PER = 10;
const dateFmt = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" });
const TOPIC_ORDER = new Map<string, number>(QA_TOPICS.map((t, i) => [t, i]));
const TOPICS = QA_TOPICS.filter((t) => QA.some((x) => x.topic === t));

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
            "group grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_14px] items-center gap-x-3.5 gap-y-1 border-none bg-transparent px-1 py-[22px] text-right text-[clamp(17px,1.35vw,21px)] leading-[1.45] transition-colors duration-[250ms] hover:text-ink cmp:grid-cols-[160px_minmax(0,1fr)_14px]",
            open ? "text-ink" : "text-muted",
          )}
        >
          <span className="col-span-2 text-base text-blue cmp:col-span-1">{item.topic}</span>
          <span className="[text-wrap:pretty]">
            <Highlight text={item.q} terms={terms} />
          </span>
          <span aria-hidden="true" className={cn("h-2.5 w-2.5 rounded-full transition-[background] duration-[250ms]", open ? "bg-accent" : "bg-ink/[.18]")} />
        </button>
      </h3>
      <div id={panel} role="region" hidden={!open} className="pb-[clamp(24px,2.6vw,40px)]">
        <div className="rounded-[22px] bg-paper px-[clamp(22px,3vw,52px)] py-[clamp(24px,2.8vw,44px)]">
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
            <span className="text-[17px] font-bold text-blue">נבדק ע״י: {item.reviewer}</span>
            {item.pending && <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-accent">ממתין לאישור</span>}
            <span className="ms-auto tabular-nums text-muted">{dateFmt.format(new Date(item.date))}</span>
          </div>
          <p className="m-0 whitespace-pre-line text-[17px] leading-[1.85] text-ink [text-wrap:pretty]">
            <Highlight text={item.a} terms={terms} />
          </p>
        </div>
      </div>
    </li>
  );
}

export function QaDirectory({ onAsk }: { onAsk: (prefill: { topic?: QaTopic; question?: string }) => void }) {
  const [rq, setRq] = useState(() => (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("q") ?? "" : ""));
  const [topic, setTopic] = useState<TopicOpt>(ALL);
  const [sort, setSort] = useState<Sort>("relevant");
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
        sort === "new" ? byDate(a.item, b.item) : b.score - a.score || TOPIC_ORDER.get(a.item.topic)! - TOPIC_ORDER.get(b.item.topic)! || byDate(a.item, b.item),
      )
      .map((h) => h.item);
  }, [hits, topic, sort]);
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
        <nav aria-label="פירורי לחם" data-hero-in="0" className="flex items-center gap-2 text-sm text-muted">
          <SiteLink to="/" className="text-muted hover:text-blue">
            דף הבית
          </SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            שאלות ותשובות
          </span>
        </nav>

        <div className="mt-[clamp(28px,4vw,64px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <h1 className="m-0 font-display text-[clamp(68px,11vw,196px)] font-normal leading-[.86]">
            <span className="block overflow-hidden pb-[.06em]">
              <span data-line className="block">
                שאלות <span className="text-blue">ותשובות</span>
              </span>
            </span>
          </h1>
          <div data-hero-in="100" className="w-[min(100%,420px)] dsk:mb-[calc(clamp(68px,11vw,196px)*0.107-11px)]">
            <p className="m-0 text-[clamp(17px,1.3vw,20px)] leading-[1.6] text-muted [text-wrap:pretty]">
              שאלות נפוצות בכשרות, עם תשובות מרבני ועד רבני אירופה. לא מצאתם תשובה?{" "}
              <a href="#ask" className="text-blue underline underline-offset-4 hover:text-accent">
                שאלו את הרב
              </a>
              .
            </p>
          </div>
        </div>

        {/* Search + filters: one row on desktop, same order and look as the restaurants and products directories. */}
        <div data-hero-in="200" className="-mx-[calc(20px-2.5vw)] mt-[clamp(40px,4.4vw,72px)] flex flex-wrap items-center gap-3 rounded-[24px] bg-paper p-[clamp(12px,1.4vw,20px)] cmp:mx-0">
          <div className="relative min-w-[min(100%,240px)] flex-1">
            <label htmlFor="qa-q" className="sr-only">
              חיפוש שאלה
            </label>
            <Search size={20} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="qa-q"
              type="search"
              value={rq}
              onChange={(e) => onQuery(e.target.value)}
              placeholder="מה רציתם לשאול? למשל: יין נסך"
              autoComplete="off"
              enterKeyHint="search"
              className="h-14 w-full rounded-full border-[1.5px] border-transparent bg-white pe-12 ps-[52px] text-[17px] text-ink outline-none transition-[border-color] duration-[250ms] focus:border-blue [&::-webkit-search-cancel-button]:hidden"
            />
            {rq && (
              <button
                type="button"
                onClick={() => onQuery("")}
                aria-label="ניקוי החיפוש"
                className="absolute left-3 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-none bg-paper text-ink hover:bg-ink hover:text-white"
              >
                <X size={16} strokeWidth={2} />
              </button>
            )}
          </div>
          <FilterSelect<TopicOpt>
            label="נושא:"
            value={topic}
            onChange={withReset(setTopic)}
            options={([ALL, ...TOPICS] as TopicOpt[]).map((t) => ({ value: t, label: t === ALL ? "כל הנושאים" : t, count: topicCount(t) }))}
            className="min-w-[220px] flex-1 cmp:flex-none"
          />
          <FilterSelect<Sort>
            label="מיון:"
            value={sort}
            onChange={withReset(setSort)}
            options={[
              { value: "relevant", label: q ? "הכי רלוונטי" : "לפי נושא", count: filtered.length },
              { value: "new", label: "החדשות קודם", count: filtered.length },
            ]}
            className="min-w-[200px] flex-1 cmp:flex-none"
          />
        </div>

        <div id="qa-results" className="mt-6 flex scroll-mt-28 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p aria-live="polite" className="m-0 text-[15px] text-muted">
            <span className="font-body tabular-nums text-ink">{filtered.length}</span> שאלות {filtersOn ? "נמצאו" : "במאגר"}
          </p>
          {filtersOn && filtered.length > 0 && (
            <button type="button" onClick={reset} className="cursor-pointer border-none bg-transparent p-0 text-[15px] text-blue underline underline-offset-4 hover:text-accent">
              ניקוי הסינון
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
                  עוד לא נשאלנו על <span className="text-blue">״{q}״</span>
                </>
              ) : (
                "אין שאלות בנושא הזה"
              )}
            </div>
            <p className="mb-0 mt-4 max-w-[480px] text-[17px] leading-[1.6] text-muted">שלחו את השאלה לרבני הוועד, והתשובה תגיע אליכם אישית.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onAsk({ topic: topic === ALL ? undefined : topic, question: q })}
                className="inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full border-none bg-accent px-[22px] font-normal text-white hover:bg-accent-hover"
              >
                שליחת השאלה לרב <span aria-hidden="true">←</span>
              </button>
              <button type="button" onClick={reset} className="h-12 cursor-pointer rounded-full border-[1.5px] border-ink bg-transparent px-[22px] font-bold hover:bg-ink hover:text-white">
                ניקוי הסינון
              </button>
            </div>
          </div>
        )}

        <Pagination
          page={cur}
          total={totalPages}
          label="מעבר בין עמודי השאלות"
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
