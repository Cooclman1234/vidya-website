import type { AuthUser, Names, SignInInput, SignUpInput, SignUpResult } from "./types";

/*
 * What apps depend on, split by what each caller needs (interface
 * segregation): a log-in page needs an Authenticator, a route that checks the
 * caller needs only a SessionReader. SupabaseAuth implements all of them; an
 * app picks the ones it uses in its composition root.
 */

/** Signs learners up, in and out. */
export interface Authenticator {
  /**
   * Creates the account; the names go along as metadata, and the database
   * makes the learner's profile from them. `confirmUrl` is where the
   * confirmation link in the email leads back to.
   */
  signUp(input: SignUpInput, options?: { confirmUrl?: string }): Promise<SignUpResult>;
  signIn(input: SignInInput): Promise<AuthUser>;
  signOut(): Promise<void>;
}

/** Who is signed in, checked rather than taken on trust. */
export interface SessionReader {
  /** The signed-in learner with their profile, or null. */
  currentUser(): Promise<AuthUser | null>;
  /** Only the signed-in learner's id, or null: cheaper, for checking who is calling. */
  currentUserId(): Promise<string | null>;
}

/** The learner's own name. Email changes go through Auth, not here. */
export interface ProfileEditor {
  rename(names: Names): Promise<AuthUser>;
}

/** Tells the app when the learner signs in or out, e.g. in another tab. */
export interface AuthEvents {
  onChange(listener: (signedIn: boolean) => void): () => void;
}
