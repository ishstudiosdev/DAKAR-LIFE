// Server-only: uses the Supabase service role key to bypass RLS for
// trusted backend operations (payment webhooks, admin tasks). Never import
// this from a "use client" component or anywhere that reaches the browser.
import { createClient } from "@supabase/supabase-js";

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
