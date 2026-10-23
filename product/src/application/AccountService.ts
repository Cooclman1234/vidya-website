import type { Authenticator, AuthUser, Names, ProfileEditor } from "@vidya/auth";

/** The session, as far as the account needs it: told when the learner's name changes. */
export interface AccountSession {
  update(user: AuthUser): void;
}

/** The learner's own account: their name, and signing out. */
export class AccountService {
  constructor(
    private readonly auth: Pick<Authenticator, "signOut"> & ProfileEditor,
    private readonly session: AccountSession,
  ) {}

  async rename(names: Names): Promise<AuthUser> {
    const user = await this.auth.rename(names);
    this.session.update(user);
    return user;
  }

  signOut(): Promise<void> {
    return this.auth.signOut();
  }
}
