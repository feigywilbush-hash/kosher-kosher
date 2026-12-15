import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { COLLECTIONS, type CollectionId } from "./schema";
import { titleOf, type ContentStore, type Item } from "./store";
import type { SiteRequest } from "./requests";

type Ctx = {
  store: ContentStore;
  data: Partial<Record<CollectionId, Item[]>>;
  requests: SiteRequest[] | null;
  /** Reloads one collection (or everything) from the store. */
  refresh: (c?: CollectionId | "requests") => Promise<void>;
  titles: (c: CollectionId) => string[];
  toast: (msg: string) => void;
};

const AdminCtx = createContext<Ctx | null>(null);

export function AdminProvider({ store, children }: { store: ContentStore; children: ReactNode }) {
  const [data, setData] = useState<Ctx["data"]>({});
  const [requests, setRequests] = useState<SiteRequest[] | null>(null);
  const [msg, setMsg] = useState("");

  const refresh = useCallback(
    async (c?: CollectionId | "requests") => {
      if (!c || c === "requests") setRequests(await store.requests());
      const ids: CollectionId[] = c ? (c === "requests" ? [] : [c]) : [...COLLECTIONS.map((x) => x.id), "pages"];
      const loaded = await Promise.all(ids.map(async (id) => [id, await store.load(id)] as const));
      setData((d) => ({ ...d, ...Object.fromEntries(loaded) }));
    },
    [store],
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 3200);
    return () => clearTimeout(t);
  }, [msg]);

  const value = useMemo<Ctx>(
    () => ({
      store,
      data,
      requests,
      refresh,
      titles: (c) => (data[c] ?? []).map((x) => titleOf(c, x)).filter(Boolean),
      toast: setMsg,
    }),
    [store, data, requests, refresh],
  );

  return (
    <AdminCtx.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center">
        {msg && <span className="rounded-full bg-ink px-5 py-3 text-sm font-bold text-white shadow-lg">{msg}</span>}
      </div>
    </AdminCtx.Provider>
  );
}

export function useAdmin() {
  const c = useContext(AdminCtx);
  if (!c) throw new Error("useAdmin outside AdminProvider");
  return c;
}
