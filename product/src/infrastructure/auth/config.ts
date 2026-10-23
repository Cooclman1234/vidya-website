import { supabaseConfig, type SupabaseConfig } from "@vidya/auth";

/**
 * This app's Supabase project, from .env.local. The variables are written out
 * in full so Next.js puts them into the browser bundle.
 */
export function appSupabaseConfig(): SupabaseConfig {
  return supabaseConfig({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}
