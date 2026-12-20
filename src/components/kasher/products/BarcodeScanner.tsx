import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { CameraOff, X } from "lucide-react";
import { lang, langInfo, t } from "@/i18n";

type Status = "starting" | "scanning" | "denied" | "unavailable";

const CORNERS = [
  "start-0 top-0 border-s-4 border-t-4 rounded-ss-[14px]",
  "end-0 top-0 border-e-4 border-t-4 rounded-se-[14px]",
  "bottom-0 start-0 border-b-4 border-s-4 rounded-es-[14px]",
  "bottom-0 end-0 border-b-4 border-e-4 rounded-ee-[14px]",
];

/** Retail barcodes on grocery packs. */
const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"];

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorCtor = { new (o: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> };

/**
 * Full-screen camera scanner. Uses the browser's built-in BarcodeDetector where it exists
 * (Chrome / Android) and falls back to ZXing (iPhone Safari, Firefox), loaded only when opened.
 */
export function BarcodeScanner({ onResult, onClose }: { onResult: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<Status>("starting");
  const [manual, setManual] = useState("");
  const done = useRef(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let zxingStop: (() => void) | null = null;
    let cancelled = false;
    const finish = (code: string) => {
      if (done.current || !code) return;
      done.current = true;
      navigator.vibrate?.(60);
      onResult(code.replace(/\D/g, "") || code);
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setStatus("unavailable");
      const Native = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
      let native: Detector | null = null;
      if (Native) {
        try {
          const supported = (await Native.getSupportedFormats?.()) ?? FORMATS;
          const formats = FORMATS.filter((f) => supported.includes(f));
          if (formats.length) native = new Native({ formats });
        } catch {
          native = null;
        }
      }

      try {
        if (native) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
          if (cancelled) return;
          const v = video.current!;
          v.srcObject = stream;
          await v.play();
          setStatus("scanning");
          const tick = async () => {
            if (cancelled || done.current) return;
            if (v.readyState >= 2) {
              try {
                const [hit] = await native!.detect(v);
                if (hit) return finish(hit.rawValue);
              } catch {
                /* frame not ready */
              }
            }
            raf = requestAnimationFrame(tick);
          };
          tick();
        } else {
          const { BrowserMultiFormatReader } = await import("@zxing/browser");
          if (cancelled) return;
          const reader = new BrowserMultiFormatReader();
          const controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: "environment" } }, audio: false }, video.current!, (res) => {
            if (res) finish(res.getText());
          });
          zxingStop = () => controls.stop();
          if (cancelled) return zxingStop();
          setStatus("scanning");
        }
      } catch (err) {
        const name = (err as DOMException)?.name;
        setStatus(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable");
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      zxingStop?.();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onResult]);

  // Modal basics: focus the close button, Escape closes, page behind doesn't scroll.
  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prev;
    };
  }, [onClose]);

  const submitManual = (e: FormEvent) => {
    e.preventDefault();
    const code = manual.replace(/\D/g, "");
    if (code) onResult(code);
  };

  return createPortal(
    <div dir={langInfo.dir} lang={lang} data-lenis-prevent className="fixed inset-0 z-[100] grid place-items-center p-4 font-body">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/60 backdrop-blur-[6px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("סריקת ברקוד")}
        className="relative flex max-h-[calc(100dvh-32px)] w-full max-w-[520px] flex-col overflow-y-auto rounded-[32px] bg-paper text-ink shadow-[0_40px_80px_-30px_rgba(5,11,30,.9)]"
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-6 cmp:px-7 cmp:pt-7">
          <div>
            <h2 className="m-0 font-display text-[clamp(38px,6vw,52px)] font-normal leading-[.95]">
              {t("סריקת")} <span className="text-blue">{t("ברקוד")}</span>
            </h2>
            <p className="m-0 mt-2 text-base leading-[1.5] text-muted">{t("כוונו את המצלמה לפסים שעל האריזה")}</p>
          </div>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label={t("סגירת הסורק")}
            className="grid h-12 w-12 flex-none cursor-pointer place-items-center rounded-full border-[1.5px] border-ink/20 bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-white"
          >
            <X size={22} strokeWidth={2} />
          </button>
        </div>

        {/* Camera panel in the look of the home page barcode section: blue grid, white corner brackets, red laser. */}
        <div className="relative mx-4 aspect-[4/3] overflow-hidden rounded-[28px] bg-blue cmp:mx-6">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px)",
              backgroundSize: "44px 44px",
            }}
          />
          <video ref={video} playsInline muted className={`absolute inset-0 h-full w-full object-cover ${status === "scanning" ? "" : "opacity-0"}`} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className={`relative h-[52%] w-[80%] ${status === "scanning" ? "shadow-[0_0_0_2000px_rgba(35,70,211,.45)]" : ""} rounded-[14px]`}>
              {CORNERS.map((c) => (
                <span key={c} className={`absolute h-10 w-10 border-white ${c}`} />
              ))}
              {status !== "denied" && status !== "unavailable" && (
                <span className="kk-scan absolute inset-x-3 h-0.5 rounded-sm bg-[#FF5A3C] shadow-[0_0_12px_3px_rgba(255,90,60,.75),0_0_40px_8px_rgba(208,65,40,.35)]" />
              )}
            </div>
          </div>
          {status === "starting" && <div className="absolute inset-x-0 bottom-5 text-center text-sm text-white/85">{t("פותחים את המצלמה…")}</div>}
          {(status === "denied" || status === "unavailable") && (
            <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-10 text-center text-white">
              <CameraOff size={40} strokeWidth={1.6} aria-hidden="true" />
              <div className="font-display text-[30px] leading-tight">{status === "denied" ? t("אין גישה למצלמה") : t("המצלמה לא זמינה")}</div>
              <p className="m-0 max-w-[320px] text-[15px] leading-[1.6] text-white/85">
                {status === "denied" ? t("אשרו גישה למצלמה בהגדרות הדפדפן ונסו שוב, או הקלידו את המספר שמתחת לפסים.") : t("אפשר להקליד את המספר שמתחת לפסים.")}
              </p>
            </div>
          )}
        </div>

        <form onSubmit={submitManual} className="px-4 pb-6 pt-5 cmp:px-6 cmp:pb-7">
          <label htmlFor="scan-manual" className="mb-2.5 block text-sm font-bold">
            {t("או הקלידו את מספר הברקוד")}
          </label>
          <div className="flex gap-2.5">
            <input
              id="scan-manual"
              inputMode="numeric"
              autoComplete="off"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder="7290000123456"
              className="h-14 min-w-0 flex-1 rounded-[18px] border-[1.5px] border-ink/[.18] bg-white px-5 text-right font-mono text-[19px] tracking-[.12em] text-ink outline-none [direction:ltr] placeholder:text-ink/30 focus:border-blue"
            />
            <button
              type="submit"
              disabled={!manual.trim()}
              className="flex h-14 flex-none cursor-pointer items-center gap-2 rounded-[18px] border-none bg-accent px-6 text-base font-bold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-accent"
            >
              {t("בדיקה")} <span aria-hidden="true">{t("←")}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
