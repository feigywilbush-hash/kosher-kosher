/**
 * Content comes from the admin and from visitors' forms, so addresses in it are checked before the
 * site uses them. Script addresses (javascript:, vbscript:, data: other than pictures) become empty.
 */
const DANGEROUS = /^(javascript|vbscript|livescript|file|data):/i;
const SAFE_DATA = /^data:image\/(png|jpe?g|webp|gif|avif);/i;

export function safeUrl(v: string): string {
  // Browsers ignore control characters and spaces inside the scheme, so check without them.
  const plain = v.replace(/[\u0000- \u007f-\u009f]/g, "");
  return DANGEROUS.test(plain) && !SAFE_DATA.test(plain) ? "" : v;
}

/** Walks a content item and clears every unsafe address in it. Ordinary text is left as is. */
export function cleanUrls<T>(v: T): T {
  if (typeof v === "string") return safeUrl(v) as T;
  if (Array.isArray(v)) return v.map(cleanUrls) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cleanUrls(x)])) as T;
  return v;
}
