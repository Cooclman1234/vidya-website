import type { Session, User } from "@/core/session/Session";

/** Until authentication exists, everyone is this one learner. */
export class DemoSession implements Session {
  constructor(private readonly user: User = { id: "demo", displayName: "Gagan" }) {}

  currentUser(): User {
    return this.user;
  }
}
