import { AuthConfigError } from "./errors";

/** Where the Supabase project is, and the key that is safe to send to browsers. */
export interface SupabaseConfig {
  url: string;
  /** The anon (or publishable) key. Row-level security decides what it may do. */
  anonKey: string;
}

/**
 * Checks the settings an app read from its environment. Apps read the
 * variables themselves (Next.js only puts NEXT_PUBLIC_* values into the
 * browser bundle where they are written out literally) and pass them here.
 */
export function supabaseConfig(values: { url?: string; anonKey?: string }): SupabaseConfig {
  const url = values.url?.trim().replace(/\/+$/, "");
  const anonKey = values.anonKey?.trim();
  if (!url || !anonKey) {
    throw new AuthConfigError(
      "Supabase isn’t set up: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and restart the dev server.",
    );
  }
  return { url, anonKey };
}
