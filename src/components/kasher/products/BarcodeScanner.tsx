import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { CameraOff, X } from "lucide-react";

type Status = "starting" | "scanning" | "denied" | "unavailable";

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
    <div dir="rtl" lang="he" data-lenis-prevent className="fixed inset-0 z-[100] grid place-items-center p-4 font-body">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/60 backdrop-blur-[6px]" />
      <div role="dialog" aria-modal="true" aria-label="סריקת ברקוד" className="relative flex w-full max-w-[480px] flex-col overflow-hidden rounded-[28px] bg-ink text-paper shadow-[0_40px_80px_-30px_rgba(5,11,30,.9)]">
      <div className="flex items-center justify-between px-5 pb-3 pt-5">
        <div>
          <div className="font-display text-[32px] leading-none">סריקת ברקוד</div>
          <div className="mt-1 text-sm text-mist">כוונו את המצלמה לפסים שעל האריזה</div>
        </div>
        <button
          ref={closeBtn}
          type="button"
          onClick={onClose}
          aria-label="סגירת הסורק"
          className="grid h-12 w-12 cursor-pointer place-items-center rounded-full border-none bg-paper/10 text-paper hover:bg-paper hover:text-ink"
        >
          <X size={22} strokeWidth={2} />
        </button>
      </div>

      <div className="relative mx-4 aspect-[4/3] overflow-hidden rounded-[20px] bg-black">
        <video ref={video} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
        {status === "scanning" && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
            {/* Viewfinder: dims everything outside the frame, red scan line runs inside it. */}
            <div className="relative h-[42%] w-[80%] rounded-[22px] shadow-[0_0_0_2000px_rgba(12,23,51,.55)]">
              <span className="absolute inset-0 rounded-[22px] border-[3px] border-paper/90" />
              <span className="kk-scan absolute inset-x-4 h-[2px] rounded-full bg-accent shadow-[0_0_14px_2px_rgba(208,65,40,.8)]" />
            </div>
          </div>
        )}
        {status === "starting" && <div className="absolute inset-0 grid place-items-center text-mist">פותחים את המצלמה…</div>}
        {(status === "denied" || status === "unavailable") && (
          <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
            <CameraOff size={44} strokeWidth={1.6} className="text-sky" aria-hidden="true" />
            <div className="font-display text-[30px] leading-tight">{status === "denied" ? "אין גישה למצלמה" : "המצלמה לא זמינה"}</div>
            <p className="m-0 max-w-[340px] text-base leading-[1.6] text-mist">
              {status === "denied" ? "אשרו גישה למצלמה בהגדרות הדפדפן ונסו שוב, או הקלידו את המספר שמתחת לפסים." : "אפשר להקליד את המספר שמתחת לפסים."}
            </p>
          </div>
        )}
      </div>

      <form onSubmit={submitManual} className="flex gap-2 p-4">
        <label htmlFor="scan-manual" className="sr-only">
          הקלדת ברקוד
        </label>
        <input
          id="scan-manual"
          inputMode="numeric"
          dir="ltr"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          placeholder="או הקלידו את מספר הברקוד"
          className="h-14 min-w-0 flex-1 rounded-full border-[1.5px] border-paper/20 bg-paper/10 px-5 text-right font-body tabular-nums text-[17px] text-paper outline-none placeholder:font-body placeholder:text-mist focus:border-sky"
        />
        <button type="submit" className="h-14 flex-none cursor-pointer rounded-full border-none bg-accent px-6 text-base text-white hover:bg-accent-hover">
          חיפוש
        </button>
      </form>
      </div>
    </div>,
    document.body,
  );
}
