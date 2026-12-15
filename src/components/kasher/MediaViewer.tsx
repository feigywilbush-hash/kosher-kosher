import { useEffect } from "react";
import { X } from "lucide-react";

/** YouTube id from any common link shape (watch, youtu.be, shorts, embed). */
export const youTubeId = (url: string) => url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];

export type ViewerMedia = { title: string; note?: string; image?: string; video?: string; pdf?: string };

/** Full-screen viewer for one picture or video. Closes on Escape, the ✕ or a click outside. */
export function MediaViewer({ media, onClose }: { media: ViewerMedia; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const yt = media.video && youTubeId(media.video);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={media.title}
      onClick={onClose}
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-4 bg-ink/90 p-4 cmp:p-10"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="סגירה"
        autoFocus
        className="absolute left-4 top-4 grid h-12 w-12 cursor-pointer place-items-center rounded-full border-[1.5px] border-white/60 bg-transparent text-white hover:border-white"
      >
        <X size={22} />
      </button>
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-full w-full max-w-[1000px] flex-col items-center gap-3">
        {media.video ? (
          yt ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`}
              title={media.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="aspect-video w-full rounded-[18px] border-0 bg-black"
            />
          ) : (
            <video src={media.video} controls autoPlay playsInline className="max-h-[78vh] w-full rounded-[18px] bg-black" />
          )
        ) : media.pdf ? (
          <iframe src={media.pdf} title={media.title} className="h-[72vh] w-full rounded-[18px] border-0 bg-white" />
        ) : (
          <img src={media.image} alt={media.title} className="max-h-[78vh] max-w-full rounded-[18px] bg-white object-contain" />
        )}
        {media.title && <p className="m-0 text-center text-lg font-bold text-white">{media.title}</p>}
        {media.note && <p className="-mt-2 mb-0 text-center text-[15px] text-mist">{media.note}</p>}
        {media.pdf && !media.video && (
          <a
            href={media.pdf}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-bold text-ink hover:bg-sky hover:text-ink"
          >
            פתיחת הקובץ בחלון חדש <span aria-hidden="true">←</span>
          </a>
        )}
      </div>
    </div>
  );
}
