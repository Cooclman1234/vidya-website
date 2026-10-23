/**
 * @vidya/auth: who is signed in to Vidya.
 *
 *   "@vidya/auth"          types, ports, validation and errors: safe anywhere
 *   "@vidya/auth/browser"  the Supabase client and auth for the browser
 *   "@vidya/auth/server"   the same for the server, plus the service role
 *
 * Apps depend on the ports (Authenticator, SessionReader, ProfileEditor,
 * AuthEvents) and get SupabaseAuth from their composition root.
 */
export type { AuthUser, Names, SignInInput, SignUpInput, SignUpResult } from "./types";
export { displayName } from "./types";
export type { Authenticator, AuthEvents, ProfileEditor, SessionReader } from "./ports";
export { AuthConfigError, AuthError } from "./errors";
export { NAME_MAX, PASSWORD_MAX, PASSWORD_MIN, checkNames, checkSignIn, checkSignUp } from "./validation";
export { supabaseConfig, type SupabaseConfig } from "./config";
export type { SupabaseClient } from "./supabase/clients";
