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

  // Files go to a private bucket that only the admin can open. Photos are re-drawn first,
  // which drops hidden details such as the location where they were taken.
  const paths: string[] = [];
  for (const raw of files.slice(0, 6)) {
    if (raw.size > 15 * 1024 * 1024) continue;
    const f = await stripPhoto(raw);
    const ext = f.type === "image/jpeg" ? "jpg" : (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("requests").upload(path, f, { contentType: f.type });
    if (!error) paths.push(path);
  }

  const { error } = await supabase.from("requests").insert({ kind, data, contact, files: paths });
  if (error) throw new Error(error.message);
}

export const SEND_ERROR = "השליחה לא הצליחה. נסו שוב בעוד רגע, או כתבו לנו בוואטסאפ.";

/** Re-encodes a JPEG/PNG/WebP photo through a canvas (max 2400px), which removes its EXIF data. */
async function stripPhoto(f: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return f;
  try {
    const bmp = await createImageBitmap(f);
    const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const type = f.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, type, 0.88));
    return blob ? new File([blob], f.name.replace(/\.\w+$/, type === "image/png" ? ".png" : ".jpg"), { type }) : f;
  } catch {
    return f;
  }
}
