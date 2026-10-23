"use client";

import { NAME_MAX } from "@vidya/auth";
import { useState } from "react";
import { useApp, useCurrentUser } from "../../di/AppProvider";
import { useAction } from "../../hooks/useAction";
import { TextField } from "../../primitives/Field";
import { TopBar } from "../../shell/TopBar";
import { accountPath, loginPath } from "../../routes";
import s from "./AuthPage.module.css";

/** The learner's account: their name (the only part they change here), and signing out. */
export function AccountView() {
  const { account } = useApp();
  const user = useCurrentUser();
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [saved, setSaved] = useState(false);

  const rename = useAction(() => account.rename({ firstName, lastName }));
  const signOut = useAction(() => account.signOut());
  const changed = firstName !== user.firstName || lastName !== user.lastName;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaved(false);
    const result = await rename.run();
    if (result.ok) {
      setFirstName(result.value.firstName);
      setLastName(result.value.lastName);
      setSaved(true);
    }
  };

  const leave = async () => {
    if ((await signOut.run()).ok) window.location.assign(loginPath());
  };

  return (
    <>
      <TopBar crumbs={[{ label: "Account", href: accountPath() }]} />
      <main id="main" className="wrap">
        <div className={s.main} style={{ marginInline: "auto" }}>
          <form className={s.card} onSubmit={submit} noValidate>
            <div className={s.head}>
              <span className="eyebrow">Your account</span>
              <h1 className={s.title}>{user.displayName}</h1>
              <p className="small">Signed in as {user.email}</p>
            </div>

            <div className={s.names}>
              <TextField
                label="First name"
                autoComplete="given-name"
                maxLength={NAME_MAX}
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  setSaved(false);
                }}
              />
              <TextField
                label="Last name"
                autoComplete="family-name"
                maxLength={NAME_MAX}
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  setSaved(false);
                }}
              />
            </div>

            {rename.error && (
              <p className={s.error} role="alert">
                {rename.error}
              </p>
            )}
            {saved && !changed && (
              <p className={s.notice} role="status">
                Your name is saved.
              </p>
            )}

            <div className={s.row}>
              <button type="submit" className="btn btn--primary" disabled={!changed || rename.pending}>
                {rename.pending ? "Saving…" : "Save name"}
              </button>
            </div>

            <div className={s.section}>
              <div className={s.row}>
                <span className="small">Done for now?</span>
                <button type="button" className="btn btn--ghost" onClick={leave} disabled={signOut.pending}>
                  {signOut.pending ? "Signing out…" : "Sign out"}
                </button>
              </div>
              {signOut.error && (
                <p className={s.error} role="alert">
                  {signOut.error}
                </p>
              )}
            </div>
          </form>
        </div>
      </main>
    </>
  );
}
