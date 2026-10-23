/** A failure the learner should read as it is, e.g. "That email and password don't match." */
export class AuthError extends Error {
  constructor(
    message: string,
    /** Supabase's error code when it came from there, for callers that branch on it. */
    readonly code?: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

/** The app is missing its Supabase settings. Meant for the developer, not the learner. */
export class AuthConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthConfigError";
  }
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don’t match.",
  email_not_confirmed: "Confirm your email first: open the link we sent you.",
  user_already_exists: "There’s already an account with that email. Log in instead.",
  email_exists: "There’s already an account with that email. Log in instead.",
  weak_password: "Choose a stronger password: at least 8 characters.",
  signup_disabled: "Sign-ups are closed right now.",
  email_address_invalid: "That email address can’t be used.",
  over_email_send_rate_limit: "Too many emails were sent. Wait a minute and try again.",
  over_request_rate_limit: "Too many tries. Wait a minute and try again.",
  user_banned: "This account is blocked.",
  session_expired: "You were signed out. Log in again.",
  refresh_token_not_found: "You were signed out. Log in again.",
};

/** Turns a Supabase Auth error into one the learner can act on. */
export function authErrorFrom(error: { message: string; code?: string; status?: number }): AuthError {
  const known = error.code && MESSAGES[error.code];
  if (known) return new AuthError(known, error.code);
  if (error.status === 429) return new AuthError(MESSAGES.over_request_rate_limit, error.code);
  if (error.status === undefined || error.status >= 500) {
    return new AuthError("Vidya couldn’t reach its sign-in service. Try again in a moment.", error.code);
  }
  return new AuthError(error.message, error.code);
}
