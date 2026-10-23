import { AuthConfigError, type SupabaseClient } from "@vidya/auth";
import { createServerSupabase, createServiceSupabase, SupabaseAuth } from "@vidya/auth/server";
import { cookies } from "next/headers";
import { appSupabaseConfig } from "./config";

/* Server only: pages, layouts and route handlers. */

/** Supabase as the learner whose cookies came with this request; row-level security applies. */
export async function learnerSupabase(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerSupabase(appSupabaseConfig(), {
    getAll: () => store.getAll(),
    setAll: (list) => {
      try {
        list.forEach(({ name, value, options }) => store.set(name, value, options));
      } catch {
        // A Server Component can't set cookies. The proxy refreshes the session
        // before the page renders, so there is nothing to write here.
      }
    },
  });
}

export async function serverAuth(): Promise<SupabaseAuth> {
  return new SupabaseAuth(await learnerSupabase());
}

/**
 * The service role, which skips row-level security: for what learners may
 * not write themselves. Never reaches the browser.
 */
export function serviceSupabase(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) throw new AuthConfigError("SUPABASE_SERVICE_ROLE_KEY isn’t set in .env.local.");
  return createServiceSupabase(appSupabaseConfig().url, key);
}
