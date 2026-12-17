import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

let client: SupabaseClient | undefined;

/** The browser-side client. The session comes from the auth cookies. */
export function createClient(): SupabaseClient {
  if (client) return client;
  const env = supabaseEnv();
  if (!env) throw new Error("Supabase is not configured: see .env.example");
  client = createBrowserClient(env.url, env.key);
  return client;
}
