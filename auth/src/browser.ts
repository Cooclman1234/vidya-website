/** In the browser: one Supabase client per tab, sharing the session with the server through cookies. */
export { createBrowserSupabase } from "./supabase/clients";
export { SupabaseAuth } from "./supabase/SupabaseAuth";
