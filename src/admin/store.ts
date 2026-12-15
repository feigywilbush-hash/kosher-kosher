/**
 * Where the admin reads and saves content. The screens only talk to a ContentStore,
 * so the storage behind it (draft in the browser, a database, or GitHub) can change without touching them.
 */
import { byId, getPath, type CollectionId } from "./schema";
import type { SiteRequest, RequestStatus } from "./requests";
import { RESTAURANTS } from "@/data/restaurants";
import { HOTELS } from "@/data/hotels";
import { PRODUCTS } from "@/data/products";
import { KASHRUT_UPDATES } from "@/data/kashrut-updates";
import { QA } from "@/data/qa";
import { PRESIDENT, RABBIS } from "@/data/rabbis";
import { SUPERMARKETS } from "@/data/supermarkets";
import { DEMO_REQUESTS } from "./requests";
import { RESTAURANT_GEO } from "@/data/restaurant-geo";

export type Item = Record<string, unknown> & { id: string };

export interface ContentStore {
  /** Shown in the admin header, e.g. "טיוטה בדפדפן". */
  label: string;
  load(c: CollectionId): Promise<Item[]>;
  save(c: CollectionId, item: Item): Promise<void>;
  remove(c: CollectionId, id: string): Promise<void>;
  /** Stores a file and returns the value to keep in the field (a path under public/ or a full URL). */
  upload(file: File, folder: string): Promise<string>;
  /** Requests sent from the site's forms, newest first. */
  requests(): Promise<SiteRequest[]>;
  setRequest(id: string, status: RequestStatus, patch?: { adminNote?: string; resultId?: string }): Promise<void>;
  /** Copies a request's private files to the public media folder, for use on the site. */
  publishFiles?(paths: string[]): Promise<string[]>;
  /** Lists already moved into the database (never offered for import again). */
  importedCollections?(): Promise<string[]>;
  /** Who changed what, newest first. */
  log(): Promise<LogEntry[]>;
  /** For stores that need a signed-in admin. */
  needsLogin?: () => boolean;
  signIn?: (email: string, password: string) => Promise<void>;
  resetPassword?: (email: string) => Promise<void>;
  signOut?: () => void;
  /** Copies the content that is in the site's code today into the store (first-time setup). */
  importAll?: () => Promise<number>;
  /** Team management (only where accounts exist). */
  users?: {
    list(): Promise<{ user_id: string; email: string; role: "admin" | "editor" }[]>;
    grant(email: string, role: "admin" | "editor"): Promise<"ok" | "not_found">;
    revoke(userId: string): Promise<void>;
  };
  signUp?: (email: string, password: string) => Promise<void>;
}

export type LogEntry = { at: string; who: string; action: "create" | "update" | "delete" | "approve" | "reject"; collection: string; title: string };

const base = import.meta.env.BASE_URL;
/** Turns a resolved asset URL back into its path under public/. */
const unasset = (v: unknown) => (typeof v === "string" && base !== "/" && v.startsWith(base) ? v.slice(base.length) : typeof v === "string" && v.startsWith("/") && !v.startsWith("//") ? v.slice(1) : v);

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/** The content as it is in the site's code today, in the admin's shape. */
export function seed(c: CollectionId): Item[] {
  switch (c) {
    case "restaurants":
      return clone(RESTAURANTS).map((r) => {
        const g = RESTAURANT_GEO[r.id];
        return { ...r, category: r.category ?? "מסעדה", ...(g ? { lat: g[0], lon: g[1], ...(g[2] ? { geoApprox: true } : {}) } : {}) };
      }) as Item[];
    case "hotels": return clone(HOTELS) as Item[];
    case "products": return clone(PRODUCTS) as Item[];
    case "updates": return clone(KASHRUT_UPDATES) as Item[];
    case "qa": return clone(QA) as Item[];
    case "supermarkets": return clone(SUPERMARKETS) as Item[];
    case "mashgichim": return [];
    case "pages": return [];
    case "rabbis":
      return clone([{ ...PRESIDENT, president: true }, ...RABBIS]).map((r) => ({
        ...r,
        photo: unasset(r.photo),
        certifications: (r.certifications ?? []).map((x) =>
          typeof x === "string" ? { title: x } : { ...x, image: unasset(x.image), pdf: unasset(x.pdf), video: unasset(x.video) },
        ),
      })) as Item[];
  }
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/**
 * Keeps edits in this browser only, starting from the site's current content.
 * Used until a real storage is connected, so the screens can be tried safely.
 */
export class DraftStore implements ContentStore {
  label = "טיוטה בדפדפן הזה בלבד";
  private key = (c: CollectionId) => `kk-admin-draft:${c}`;

  async load(c: CollectionId) {
    const saved = localStorage.getItem(this.key(c));
    return saved ? (JSON.parse(saved) as Item[]) : seed(c);
  }
  private write(c: CollectionId, items: Item[]) {
    localStorage.setItem(this.key(c), JSON.stringify(items));
  }
  async save(c: CollectionId, item: Item) {
    const items = await this.load(c);
    const i = items.findIndex((x) => x.id === item.id);
    if (i >= 0) items[i] = item;
    else items.unshift(item);
    this.write(c, items);
    this.addLog({ action: i >= 0 ? "update" : "create", collection: c, title: titleOf(c, item) });
  }
  async remove(c: CollectionId, id: string) {
    const items = await this.load(c);
    const gone = items.find((x) => x.id === id);
    this.write(c, items.filter((x) => x.id !== id));
    if (gone) this.addLog({ action: "delete", collection: c, title: titleOf(c, gone) });
  }
  upload(file: File) {
    return new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(file);
    });
  }
  async requests() {
    const saved = localStorage.getItem("kk-admin-draft:requests");
    return saved ? (JSON.parse(saved) as SiteRequest[]) : DEMO_REQUESTS;
  }
  async setRequest(id: string, status: RequestStatus, patch: { adminNote?: string; resultId?: string } = {}) {
    const list = (await this.requests()).map((r) => (r.id === id ? { ...r, ...patch, status, handledAt: new Date().toISOString() } : r));
    localStorage.setItem("kk-admin-draft:requests", JSON.stringify(list));
  }
  async log() {
    return JSON.parse(localStorage.getItem("kk-admin-draft:log") ?? "[]") as LogEntry[];
  }
  addLog(e: Omit<LogEntry, "at" | "who">) {
    const list = [{ ...e, at: new Date().toISOString(), who: "אני (טיוטה)" }, ...JSON.parse(localStorage.getItem("kk-admin-draft:log") ?? "[]")].slice(0, 300);
    localStorage.setItem("kk-admin-draft:log", JSON.stringify(list));
  }
  reset() {
    Object.keys(localStorage).filter((k) => k.startsWith("kk-admin-draft:")).forEach((k) => localStorage.removeItem(k));
  }
}

export const titleOf = (c: CollectionId, item: Item) =>
  c === "pages" ? `עמוד: ${String(item.pageLabel ?? item.id)}` : String(getPath(item, byId(c)?.titleKey ?? "id") ?? "");
