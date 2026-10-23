/**
 * Who is signed in, and what signing up and logging in take.
 *
 * Plain data only: these types are the same in the browser and on the
 * server, and nothing here knows about Supabase.
 */

/** The signed-in learner, as every part of Vidya needs to know them. */
export interface AuthUser {
  /** The auth user's id; every learner's row in the database points to it. */
  readonly id: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
}

export interface Names {
  firstName: string;
  lastName: string;
}

export interface SignUpInput extends Names {
  email: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

/**
 * Signing up either signs the learner in at once, or, when the project asks
 * for a confirmed email (Supabase's default), sends a link to confirm it.
 */
export type SignUpResult =
  | { status: "signed-in"; user: AuthUser }
  | { status: "confirm-email"; email: string };

/** What to call a learner: their first name, or the start of their email. */
export function displayName(user: Pick<AuthUser, "firstName" | "email">): string {
  return user.firstName.trim() || user.email.split("@")[0] || "You";
}
