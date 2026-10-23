import { createBrowserClient as browserClient, createServerClient as serverClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { SupabaseConfig } from "../config";

/**
 * The three ways to talk to Supabase. The browser and the server share the
 * learner's session through cookies, so a page rendered on the server and
 * the code running in the tab see the same learner.
 */

export type { SupabaseClient };

export interface Cookie {
  name: string;
  value: string;
}

export interface CookieToSet extends Cookie {
  options: Record<string, unknown>;
}

/**
 * How the server reads and writes the request's cookies: from Next.js's
 * cookies() in a page or route, or from the request and response in the proxy.
 * `headers` are ones Supabase wants on the response when it sets cookies
 * (no caching of a response that carries a session).
 */
export interface CookieJar {
  getAll(): Cookie[];
  setAll(cookies: CookieToSet[], headers: Record<string, string>): void;
}

/** In the browser: the session lives in cookies, refreshed as needed. One client per tab. */
export function createBrowserSupabase(config: SupabaseConfig): SupabaseClient {
  return browserClient(config.url, config.anonKey);
}

/** On the server, for one request: acts as the learner whose cookies came with it. */
export function createServerSupabase(config: SupabaseConfig, cookies: CookieJar): SupabaseClient {
  return serverClient(config.url, config.anonKey, {
    cookies: { getAll: () => cookies.getAll(), setAll: (list, headers) => cookies.setAll(list, headers) },
  });
}

/**
 * On the server only: the service role, which skips row-level security. For
 * what learners may not write themselves (concepts, explanations, outcomes).
 * Never send its key to a browser.
 */
export function createServiceSupabase(url: string, serviceRoleKey: string): SupabaseClient {
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
