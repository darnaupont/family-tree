import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { supabaseEnv } from "./env";

/** A per-request server client that reads and refreshes the auth cookies. */
export async function createClient() {
  const env = supabaseEnv();
  if (!env) throw new Error("Supabase is not configured: see .env.example");
  // Supabase Auth reads the current time (to check token expiry), which
  // Cache Components only allows once the render is tied to a request.
  await connection();
  const cookieStore = await cookies();
  return createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(toSet) {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, which can't set cookies.
          // The proxy refreshes the session instead.
        }
      },
    },
  });
}
