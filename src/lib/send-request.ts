import { supabase } from "./supabase";

export type RequestKind = "restaurant" | "hotel" | "supermarket" | "product" | "question" | "report" | "contact" | "message";

/**
 * Sends a site form to the admin's request inbox: text fields go to data, the visitor's
 * name/phone/email to contact, and attached pictures are uploaded first.
 * nameKey: the form field that holds the visitor's own name.
 */
export async function sendRequest(kind: RequestKind, form: HTMLFormElement, nameKey: string) {
  // Without a database connection nothing can be sent, so the form shows its error instead of "received".
  if (!supabase) throw new Error("not connected");
  const fd = new FormData(form);
  const data: Record<string, string> = {};
  const files: File[] = [];
  fd.forEach((v, k) => {
    if (v instanceof File) {
      if (v.size) files.push(v);
    } else if (v.trim()) data[k] = v.trim();
  });
  const contact = { name: data[nameKey], phone: data.phone, email: data.email };
  delete data[nameKey];
  delete data.phone;
  delete data.email;

  const urls: string[] = [];
  for (const f of files.slice(0, 6)) {
    if (f.size > 15 * 1024 * 1024) continue;
    const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `requests/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from("media").upload(path, f, { contentType: f.type });
    if (!error) urls.push(supabase.storage.from("media").getPublicUrl(path).data.publicUrl);
  }

  const { error } = await supabase.from("requests").insert({ kind, data, contact, files: urls });
  if (error) throw new Error(error.message);
}

export const SEND_ERROR = "השליחה לא הצליחה. נסו שוב בעוד רגע, או כתבו לנו בוואטסאפ.";
