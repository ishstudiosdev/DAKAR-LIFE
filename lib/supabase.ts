import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const isDemo = !(url && key);

let client: SupabaseClient | null = null;
let loading: Promise<SupabaseClient | null> | null = null;

// Lazy-loaded: @supabase/supabase-js is only fetched when real credentials
// exist, so demo-mode builds (the common case until Supabase is wired up)
// never pay for it in their bundle.
export function getSupabase(): Promise<SupabaseClient | null> {
  if (isDemo) return Promise.resolve(null);
  if (client) return Promise.resolve(client);
  if (!loading)
    loading = import("@supabase/supabase-js").then(({ createClient }) => {
      client = createClient(url!, key!);
      return client;
    });
  return loading;
}
