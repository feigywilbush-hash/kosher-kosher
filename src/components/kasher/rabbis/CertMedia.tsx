import { useCallback, useState } from "react";
import { Play } from "lucide-react";
import { MediaViewer, youTubeId } from "../MediaViewer";
import type { Certification } from "@/data/rabbis";

type Media = Exclude<Certification, string>;

/** Certificates with a picture or a video: a grid of thumbnails that open full size in a viewer. */
export function CertMedia({ items }: { items: Media[] }) {
  const [open, setOpen] = useState<Media | null>(null);

  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 cmp:grid-cols-3 dsk:grid-cols-4">
        {items.map((m) => {
          const yt = m.video && youTubeId(m.video);
          const thumb = m.image || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : undefined);
          return (
            <li key={m.title}>
              <button
                type="button"
                onClick={() => setOpen(m)}
                className="group flex w-full cursor-pointer flex-col gap-2.5 border-0 bg-transparent p-0 text-right"
              >
                <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-white">
                  {thumb ? (
                    <img src={thumb} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                  ) : (
                    m.video && <video src={m.video} preload="metadata" muted playsInline className="h-full w-full object-cover" />
                  )}
                  {m.video && (
                    <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-ink/20">
                      <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-blue shadow-lg transition-transform duration-300 group-hover:scale-110">
                        <Play size={22} strokeWidth={2} className="translate-x-[-2px] fill-current" />
                      </span>
                    </span>
                  )}
                </span>
                <span className="text-[16px] font-bold leading-snug text-ink group-hover:text-blue">{m.title}</span>
                {m.note && <span className="-mt-1.5 text-sm text-muted">{m.note}</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {open && <MediaViewer media={open} onClose={close} />}
    </>
  );
}
