/**
 * The visitor's accessibility choices (the panel: src/components/kasher/A11yWidget.tsx). They are
 * classes on <html>, styled in index.css, and kept in localStorage so they stay between pages and visits.
 */
export const A11Y_KEY = "kk-a11y";
export const A11Y_ZOOMS = [1, 1.1, 1.2, 1.3, 1.4];

export type A11yPrefs = {
  zoom: number;
  contrast: boolean;
  invert: boolean;
  gray: boolean;
  links: boolean;
  font: boolean;
  still: boolean;
};
export const A11Y_NONE: A11yPrefs = { zoom: 0, contrast: false, invert: false, gray: false, links: false, font: false, still: false };

export function loadA11y(): A11yPrefs {
  try {
    return { ...A11Y_NONE, ...JSON.parse(localStorage.getItem(A11Y_KEY) || "{}") };
  } catch {
    return A11Y_NONE;
  }
}

/** Puts the choices on <html>. Also run once at start-up (main.tsx), before the page shows. */
export function applyA11y(p: A11yPrefs = loadA11y()) {
  const c = document.documentElement.classList;
  for (let i = 1; i < A11Y_ZOOMS.length; i++) c.toggle(`kk-zoom-${i}`, p.zoom === i);
  c.toggle("kk-contrast", p.contrast);
  c.toggle("kk-invert", p.invert);
  c.toggle("kk-gray", p.gray);
  c.toggle("kk-links", p.links);
  c.toggle("kk-font", p.font);
  c.toggle("kk-still", p.still);
  window.dispatchEvent(new Event("kk-a11y"));
}
