import type { SupabaseClient, User } from "@supabase/supabase-js";
import { AuthError, authErrorFrom } from "../errors";
import type { Authenticator, AuthEvents, ProfileEditor, SessionReader } from "../ports";
import type { AuthUser, Names, SignInInput, SignUpInput, SignUpResult } from "../types";
import { checkNames, checkSignIn, checkSignUp } from "../validation";

interface ProfileRow {
  first_name: string;
  last_name: string;
  email: string;
}

/**
 * Supabase Auth behind the auth ports. The same class works in the browser
 * and on the server; what differs is the client it is given (see clients.ts).
 *
 * Passwords only ever go to Supabase Auth, which keeps them hashed. The names
 * are the learner's profile (public.profiles), made by the database when the
 * account is created and the only part of it the learner can change here.
 */
export class SupabaseAuth implements Authenticator, SessionReader, ProfileEditor, AuthEvents {
  constructor(private readonly client: SupabaseClient) {}

  async signUp(input: SignUpInput, options?: { confirmUrl?: string }): Promise<SignUpResult> {
    const { firstName, lastName, email, password } = checkSignUp(input);
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
      options: { data: { first_name: firstName, last_name: lastName }, emailRedirectTo: options?.confirmUrl },
    });
    if (error) throw authErrorFrom(error);
    if (data.session && data.user) return { status: "signed-in", user: fromAuth(data.user) };
    // Without a session the email has to be confirmed first. (For an email that
    // already has an account Supabase answers the same, so as not to reveal it.)
    return { status: "confirm-email", email };
  }

  async signIn(input: SignInInput): Promise<AuthUser> {
    const { email, password } = checkSignIn(input);
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw authErrorFrom(error);
    return (await this.profileOf(data.user.id)) ?? fromAuth(data.user);
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) throw authErrorFrom(error);
  }

  async currentUserId(): Promise<string | null> {
    // getClaims verifies the access token (refreshing it first when it is
    // about to expire), unlike getSession, which trusts whatever the cookie says.
    const { data, error } = await this.client.auth.getClaims();
    if (error || !data) return null;
    return typeof data.claims.sub === "string" ? data.claims.sub : null;
  }

  async currentUser(): Promise<AuthUser | null> {
    const { data, error } = await this.client.auth.getClaims();
    if (error || !data || typeof data.claims.sub !== "string") return null;
    const { sub, email, user_metadata } = data.claims;
    const meta = (user_metadata ?? {}) as Record<string, unknown>;
    return (
      (await this.profileOf(sub)) ?? {
        id: sub,
        email: typeof email === "string" ? email : "",
        firstName: String(meta.first_name ?? ""),
        lastName: String(meta.last_name ?? ""),
      }
    );
  }

  async rename(names: Names): Promise<AuthUser> {
    const { firstName, lastName } = checkNames(names);
    const id = await this.currentUserId();
    if (!id) throw new AuthError("You were signed out. Log in again.");
    const { data, error } = await this.client
      .from("profiles")
      .update({ first_name: firstName, last_name: lastName, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("first_name, last_name, email")
      .single<ProfileRow>();
    if (error || !data) throw new AuthError("Your name couldn’t be saved. Try again.");
    return fromProfile(id, data);
  }

  onChange(listener: (signedIn: boolean) => void): () => void {
    // Supabase calls this inside its own lock: no other auth calls in here.
    const { data } = this.client.auth.onAuthStateChange((_event, session) => listener(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }

  private async profileOf(id: string): Promise<AuthUser | null> {
    const { data } = await this.client
      .from("profiles")
      .select("first_name, last_name, email")
      .eq("id", id)
      .maybeSingle<ProfileRow>();
    return data ? fromProfile(id, data) : null;
  }
}

function fromProfile(id: string, row: ProfileRow): AuthUser {
  return { id, email: row.email, firstName: row.first_name, lastName: row.last_name };
}

function fromAuth(user: User): AuthUser {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? "",
    firstName: String(meta.first_name ?? ""),
    lastName: String(meta.last_name ?? ""),
  };
}
