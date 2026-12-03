import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { getLenis, scrollToTarget } from "@/lib/scroll";

/** Scroll position of each history entry, so Back returns to where the visitor was (e.g. a card in a long list). */
const positions = new Map<string, number>();

/** Scrolls to the URL hash (or the top) on every router navigation, and restores the position on Back/Forward. */
export function ScrollManager() {
  const loc = useLocation();
  const navType = useNavigationType();
  const prevPath = useRef<string | null>(null);
  const prevKey = useRef<string | null>(null);
  const lastY = useRef(0);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const onScroll = () => (lastY.current = window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Runs before the browser clamps the scroll to the new page's height.
  useLayoutEffect(() => {
    if (prevKey.current) positions.set(prevKey.current, lastY.current);
    prevKey.current = loc.key;
  }, [loc.key]);

  useEffect(() => {
    const samePage = prevPath.current === loc.pathname;
    prevPath.current = loc.pathname;

    const saved = positions.get(loc.key);
    if (navType === "POP" && saved != null && !samePage) {
      const raf = requestAnimationFrame(() => {
        getLenis()?.resize();
        scrollToTarget(saved, true);
      });
      return () => cancelAnimationFrame(raf);
    }

    const id = decodeURIComponent(loc.hash.slice(1));
    if (!id) {
      scrollToTarget(0, !samePage);
      return;
    }
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) scrollToTarget(el, !samePage);
    });
    return () => cancelAnimationFrame(raf);
  }, [loc.key]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
