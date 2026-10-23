import type { Authenticator } from "@vidya/auth";
import { createBrowserSupabase, SupabaseAuth } from "@vidya/auth/browser";
import { appSupabaseConfig } from "@/infrastructure/auth/config";

let auth: Authenticator | undefined;

/**
 * For the log-in and sign-up pages, before anyone is signed in: only the
 * Authenticator, not the workspace's container. Made on first use, in the browser.
 */
export function authClient(): Authenticator {
  auth ??= new SupabaseAuth(createBrowserSupabase(appSupabaseConfig()));
  return auth;
}
