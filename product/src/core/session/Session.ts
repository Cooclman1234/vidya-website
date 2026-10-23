/** The signed-in learner, as the workspace needs to know them. */
export interface User {
  readonly id: string;
  /** What the workspace calls them: their first name, or the start of their email. */
  readonly displayName: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
}

/** Where the current user comes from: the auth session (see infrastructure/auth). */
export interface Session {
  currentUser(): User;
}
