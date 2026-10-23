"use client";

import { NAME_MAX, PASSWORD_MIN, type SignUpResult } from "@vidya/auth";
import Link from "next/link";
import { useState } from "react";
import { TextField } from "../../primitives/Field";
import { useAction } from "../../hooks/useAction";
import { authClient } from "../../di/authClient";
import { authCallbackPath, dashboardPath, loginPath } from "../../routes";
import s from "./AuthPage.module.css";

/**
 * First and last name, email and password. The names go with the sign-up and
 * become the learner's profile. When the project asks for a confirmed email,
 * this says to check the inbox; the link leads back through /auth/callback.
 */
export function SignUpForm() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState<string | null>(null);

  const signUp = useAction(
    (): Promise<SignUpResult> =>
      authClient().signUp(
        { firstName, lastName, email, password },
        { confirmUrl: `${window.location.origin}${authCallbackPath()}` },
      ),
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = await signUp.run();
    if (!result.ok) return;
    if (result.value.status === "signed-in") window.location.assign(dashboardPath());
    else setSent(result.value.email);
  };

  if (sent) {
    return (
      <div className={s.card} role="status">
        <div className={s.head}>
          <span className="eyebrow">Almost there</span>
          <h1 className={s.title}>Check your inbox.</h1>
        </div>
        <p className="body">
          We sent a link to <strong>{sent}</strong>. Open it in this browser to confirm your email, and you’re in.
        </p>
        <p className={s.switch}>
          Already confirmed? <Link href={loginPath()}>Log in</Link>
        </p>
      </div>
    );
  }

  return (
    <form className={s.card} onSubmit={submit} noValidate>
      <div className={s.head}>
        <span className="eyebrow">Sign up</span>
        <h1 className={s.title}>Learn anything from the ground up.</h1>
      </div>

      <div className={s.fields}>
        <div className={s.names}>
          <TextField
            label="First name"
            autoComplete="given-name"
            maxLength={NAME_MAX}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            autoFocus
            required
          />
          <TextField
            label="Last name"
            autoComplete="family-name"
            maxLength={NAME_MAX}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </div>
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters.`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      {signUp.error && (
        <p className={s.error} role="alert">
          {signUp.error}
        </p>
      )}

      <div className={s.actions}>
        <button type="submit" className="btn btn--primary" disabled={signUp.pending}>
          {signUp.pending ? "Creating your account…" : "Create account"}
        </button>
        <p className={s.switch}>
          Have an account? <Link href={loginPath()}>Log in</Link>
        </p>
      </div>
    </form>
  );
}
