/** The signed-in learner, as the workspace needs to know them. */
export interface User {
  readonly id: string;
  readonly displayName: string;
}

/**
 * Where the current user comes from. Authentication is not built yet, so the
 * container wires in a DemoSession; the real one reads the auth session.
 */
export interface Session {
  currentUser(): User;
}
