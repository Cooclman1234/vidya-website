import type { EmailOtpType, SupabaseClient } from "@supabase/supabase-js";
import type { SupabaseConfig } from "./config";
import { createServerSupabase, type CookieJar } from "./supabase/clients";
import { SupabaseAuth } from "./supabase/SupabaseAuth";

/** On the server. Never import this from code that runs in the browser. */
export { createServerSupabase, createServiceSupabase, type Cookie, type CookieJar, type CookieToSet } from "./supabase/clients";
export { SupabaseAuth } from "./supabase/SupabaseAuth";

/**
 * For the proxy that runs before every request: refreshes the learner's
 * session when it is about to expire (the new cookies go out through `cookies`)
 * and says who they are, or null when nobody is signed in.
 */
export function refreshSession(config: SupabaseConfig, cookies: CookieJar): Promise<string | null> {
  return new SupabaseAuth(createServerSupabase(config, cookies)).currentUserId();
}

/**
 * Signs the learner in from the link in a confirmation email, which carries
 * either a `code` (Supabase's default flow) or a `token_hash` and `type` (a
 * custom email template). The session cookies go out through `client`'s jar.
 * False when the link doesn't work (used, expired, or from another browser).
 */
export async function confirmFromLink(client: SupabaseClient, link: URL): Promise<boolean> {
  const code = link.searchParams.get("code");
  const tokenHash = link.searchParams.get("token_hash");
  const type = link.searchParams.get("type") as EmailOtpType | null;
  const { error } = code
    ? await client.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await client.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("The link carries no code.") };
  if (error) console.warn("[auth] confirmation link:", error.message);
  return !error;
}
