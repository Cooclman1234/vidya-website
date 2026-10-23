import { AuthError } from "./errors";
import type { Names, SignInInput, SignUpInput } from "./types";

export const NAME_MAX = 80;
export const PASSWORD_MIN = 8;
/** Supabase Auth hashes passwords with bcrypt, which reads at most 72 bytes. */
export const PASSWORD_MAX = 72;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/*
 * Checked before anything is sent, so the learner hears what to fix at once.
 * Supabase checks again; these rules only ever ask for at least as much.
 */

export function checkNames(names: Names): Names {
  return {
    firstName: requireName(names.firstName, "First name"),
    lastName: requireName(names.lastName, "Last name"),
  };
}

export function checkSignUp(input: SignUpInput): SignUpInput {
  return { ...checkNames(input), email: checkEmail(input.email), password: checkPassword(input.password) };
}

export function checkSignIn(input: SignInInput): SignInInput {
  if (!input.password) throw new AuthError("Enter your password.");
  return { email: checkEmail(input.email), password: input.password };
}

function checkEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (!email) throw new AuthError("Enter your email address.");
  if (!EMAIL.test(email)) throw new AuthError("That doesn’t look like an email address.");
  return email;
}

function checkPassword(password: string): string {
  if (password.length < PASSWORD_MIN) {
    throw new AuthError(`Choose a password of at least ${PASSWORD_MIN} characters.`);
  }
  if (new TextEncoder().encode(password).length > PASSWORD_MAX) {
    throw new AuthError(`Choose a password of at most ${PASSWORD_MAX} characters.`);
  }
  return password;
}

function requireName(value: string, field: string): string {
  const name = value.trim().replace(/\s+/g, " ");
  if (!name) throw new AuthError(`${field} is required.`);
  if (name.length > NAME_MAX) throw new AuthError(`${field} must be ${NAME_MAX} characters or fewer.`);
  return name;
}
