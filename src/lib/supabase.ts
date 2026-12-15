import { createClient } from "@supabase/supabase-js";

/**
 * The site's Supabase project. Both values are public by design: what anyone may read or write
 * is enforced by the database rules in supabase/schema.sql, not by hiding the key.
 */
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = URL && KEY ? createClient(URL, KEY) : null;
