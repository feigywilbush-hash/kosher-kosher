/**
 * Picks the admin's storage: the Supabase project when it is configured, otherwise a draft kept in this browser.
 * Tables and rules: supabase/schema.sql.
 */
import type { CollectionId } from "./schema";
import { cleanUrls } from "@/lib/safe-url";
import { COLLECTIONS } from "./schema";
import { DraftStore, seed, titleOf, type ContentStore, type Item, type LogEntry } from "./store";
import type { RequestStatus, SiteRequest } from "./requests";
import { supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";

class SupabaseStore implements ContentStore {
  label = "מחובר למסד הנתונים · כל שמירה מתפרסמת באתר";
  private session: Session | null = null;
  private ready = false;
  private allowed = false;
  /** updated_at of each item as last loaded, to catch saves that would overwrite someone else's change. */
  private seen = new Map<string, string>();

  constructor(private onAuth: () => void) {
    const sb = supabase!;
    const apply = async (s: Session | null) => {
      this.session = s;
      this.allowed = s ? !!(await sb.rpc("is_admin")).data : false;
      this.ready = true;
      onAuth();
    };
    sb.auth.getSession().then(({ data }) => apply(data.session));
    sb.auth.onAuthStateChange((_e, s) => {
      // Let the auth call finish before querying (supabase-js deadlocks on awaits inside this callback).
      setTimeout(() => apply(s), 0);
    });
  }

  private get sb() {
    return supabase!;
  }
  private get who() {
    return this.session?.user.email ?? "";
  }

  needsLogin = () => !this.ready || !this.session || !this.allowed;
  isReady = () => this.ready;
  /** Signed in, but not in the admins table. */
  isDenied = () => this.ready && !!this.session && !this.allowed;
  get email() {
    return this.who;
  }

  async signIn(email: string, password: string) {
    const { error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message === "Invalid login credentials" ? "האימייל או הסיסמה שגויים" : error.message);
  }
  async resetPassword(email: string) {
    const { error } = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + import.meta.env.BASE_URL + "admin" });
    if (error) throw new Error(error.message);
  }
  async signUp(email: string, password: string) {
    const { error } = await this.sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + import.meta.env.BASE_URL + "admin" } });
    if (error) throw new Error(error.message);
  }

  users = {
    list: async () => {
      const { data, error } = await this.sb.from("admins").select("user_id,email,role").order("created_at");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    grant: async (email: string, role: "admin" | "editor") => {
      const { data, error } = await this.sb.rpc("grant_admin", { p_email: email, p_role: role });
      if (error) throw new Error(error.message);
      return data as "ok" | "not_found";
    },
    revoke: async (userId: string) => {
      const { error } = await this.sb.from("admins").delete().eq("user_id", userId);
      if (error) throw new Error(error.message);
    },
  };

  signOut = () => {
    this.sb.auth.signOut();
  };

  async load(c: CollectionId) {
    const { data, error } = await this.sb.from("content").select("id,data,updated_at").eq("collection", c).order("sort", { ascending: true });
    if (error) throw new Error(error.message);
    for (const r of data ?? []) this.seen.set(`${c}:${r.id}`, r.updated_at);
    return (data ?? []).map((r) => cleanUrls(r.data) as Item);
  }

  async save(c: CollectionId, item: Item) {
    const { data: prev } = await this.sb.from("content").select("id,updated_at").eq("collection", c).eq("id", item.id).maybeSingle();
    // Someone else (a mashgiach adding a notice, another editor) saved this item since it was opened.
    const seen = this.seen.get(`${c}:${item.id}`);
    if (prev && seen && prev.updated_at !== seen) {
      throw new Error("הפריט עודכן בינתיים במקום אחר (למשל הודעה של משגיח). העתיקו את השינויים, רעננו את העמוד ונסו שוב");
    }
    const row: Record<string, unknown> = { collection: c, id: item.id, data: item, updated_by: this.who, updated_at: new Date().toISOString() };
    // New items go to the top of their list.
    if (!prev) row.sort = -Math.floor(Date.now() / 1000);
    const { error } = await this.sb.from("content").upsert(row);
    if (error) throw new Error(error.message);
    const { data: now } = await this.sb.from("content").select("updated_at").eq("collection", c).eq("id", item.id).maybeSingle();
    if (now) this.seen.set(`${c}:${item.id}`, now.updated_at);
    await this.addLog(prev ? "update" : "create", c, titleOf(c, item));
  }

  async remove(c: CollectionId, id: string) {
    const { data } = await this.sb.from("content").select("data").eq("collection", c).eq("id", id).maybeSingle();
    const { error } = await this.sb.from("content").delete().eq("collection", c).eq("id", id);
    if (error) throw new Error(error.message);
    await this.addLog("delete", c, data ? titleOf(c, data.data as Item) : id);
  }

  async upload(file: File, folder: string) {
    const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await this.sb.storage.from("media").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) throw new Error(error.message);
    return this.sb.storage.from("media").getPublicUrl(path).data.publicUrl;
  }

  async importAll() {
    let n = 0;
    for (const c of COLLECTIONS) {
      const rows = seed(c.id).map((item, i) => ({ collection: c.id, id: item.id, data: item, sort: i, updated_by: this.who }));
      if (!rows.length) continue;
      const { error } = await this.sb.from("content").upsert(rows, { onConflict: "collection,id", ignoreDuplicates: true });
      if (error) throw new Error(error.message);
      n += rows.length;
    }
    // From now on the database decides each list, even when empty (deleting everything stays deleted).
    await this.sb.from("content").upsert({ collection: "meta", id: "imported", data: { id: "imported", collections: COLLECTIONS.map((c) => c.id) }, updated_by: this.who });
    await this.addLog("create", "content", `העברת התוכן הקיים (${n} פריטים)`);
    return n;
  }

  async importedCollections() {
    const { data } = await this.sb.from("content").select("data").eq("collection", "meta").eq("id", "imported").maybeSingle();
    return ((data?.data as { collections?: string[] } | undefined)?.collections ?? []) as string[];
  }

  async requests() {
    const { data, error } = await this.sb.from("requests").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    // Files sent since the private bucket are paths; older ones are public URLs.
    const paths = [...new Set((data ?? []).flatMap((r) => (r.files ?? []) as string[]).filter((f) => f && !/^https?:/.test(f)))];
    const signed = new Map<string, string>();
    if (paths.length) {
      const { data: urls } = await this.sb.storage.from("requests").createSignedUrls(paths, 60 * 60 * 6);
      for (const u of urls ?? []) if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl);
    }
    return (data ?? []).map(
      (r): SiteRequest => ({
        id: r.id, kind: r.kind, status: r.status, createdAt: r.created_at, data: cleanUrls(r.data ?? {}), contact: cleanUrls(r.contact ?? {}),
        paths: (r.files ?? []).filter(Boolean),
        files: cleanUrls(((r.files ?? []) as string[]).map((f) => (/^https?:/.test(f) ? f : (signed.get(f) ?? "")))).filter(Boolean), adminNote: r.admin_note ?? undefined, reply: r.reply ?? undefined, repliedBy: r.replied_by ?? undefined, resultId: r.result_id ?? undefined, handledAt: r.handled_at ?? undefined,
      }),
    );
  }

  async setRequest(id: string, status: RequestStatus, patch: { adminNote?: string; resultId?: string } = {}) {
    const { data: r } = await this.sb.from("requests").select("kind,data").eq("id", id).maybeSingle();
    const { error } = await this.sb
      .from("requests")
      .update({
        status,
        ...(patch.adminNote !== undefined && { admin_note: patch.adminNote || null }),
        ...(patch.resultId !== undefined && { result_id: patch.resultId || null }),
        handled_at: new Date().toISOString(),
        handled_by: this.who,
      })
      .eq("id", id);
    if (error) throw new Error(error.message);
    const title = r ? String(r.data?.name || r.data?.question || r.data?.restaurant || r.kind) : id;
    await this.addLog(status === "approved" ? "approve" : status === "rejected" ? "reject" : "update", "requests", title);
  }

  async publishFiles(paths: string[]) {
    const out: string[] = [];
    for (const p of paths) {
      if (/^https?:/.test(p)) {
        out.push(p);
        continue;
      }
      const { data: blob, error } = await this.sb.storage.from("requests").download(p);
      if (error || !blob) continue;
      const ext = (p.split(".").pop() || "jpg").toLowerCase();
      const dest = `requests/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error: upErr } = await this.sb.storage.from("media").upload(dest, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (!upErr) out.push(this.sb.storage.from("media").getPublicUrl(dest).data.publicUrl);
    }
    return out;
  }

  async log() {
    const { data } = await this.sb.from("activity_log").select("*").order("at", { ascending: false }).limit(300);
    return (data ?? []) as LogEntry[];
  }

  private async addLog(action: LogEntry["action"], collection: string, title: string) {
    await this.sb.from("activity_log").insert({ who: this.who, action, collection, title });
  }
}

export function createStore(onAuth: () => void): ContentStore {
  return supabase ? new SupabaseStore(onAuth) : new DraftStore();
}
