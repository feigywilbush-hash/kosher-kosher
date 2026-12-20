import { useEffect, useState } from "react";

/** The system "reduce motion" setting, or "stop animations" in the site's accessibility panel. */
const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("kk-still");

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && still());
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(still());
    mq.addEventListener("change", on);
    window.addEventListener("kk-a11y", on);
    return () => {
      mq.removeEventListener("change", on);
      window.removeEventListener("kk-a11y", on);
    };
  }, []);
  return reduced;
}
