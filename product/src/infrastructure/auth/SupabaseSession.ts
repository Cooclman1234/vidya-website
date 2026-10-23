import { displayName, type AuthUser } from "@vidya/auth";
import type { ChangeFeed } from "@/application/ports";
import type { Session, User } from "@/core/session/Session";

/**
 * The signed-in learner, from the Supabase auth session. The server checks
 * the session and reads the profile before the page renders, and hands the
 * learner to the browser; this keeps them, and tells views when their name
 * changes.
 */
export class SupabaseSession implements Session {
  private user: User;

  constructor(
    signedIn: AuthUser,
    private readonly feed: ChangeFeed,
  ) {
    this.user = toUser(signedIn);
  }

  currentUser(): User {
    return this.user;
  }

  /** After the learner changed their name. */
  update(user: AuthUser): void {
    this.user = toUser(user);
    this.feed.publish("account");
  }
}

function toUser(user: AuthUser): User {
  return {
    id: user.id,
    displayName: displayName(user),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
  };
}
