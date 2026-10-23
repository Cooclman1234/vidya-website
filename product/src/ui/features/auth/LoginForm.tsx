"use client";

import Link from "next/link";
import { useState } from "react";
import { TextField } from "../../primitives/Field";
import { useAction } from "../../hooks/useAction";
import { authClient } from "../../di/authClient";
import { safeNext, signUpPath } from "../../routes";
import s from "./AuthPage.module.css";

/** Email and password; then on to where the learner was going (`next`), or the dashboard. */
export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const logIn = useAction(() => authClient().signIn({ email, password }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = await logIn.run();
    // A full page load, so the server renders the workspace with the new session.
    if (result.ok) window.location.assign(safeNext(next));
  };

  return (
    <form className={s.card} onSubmit={submit} noValidate>
      <div className={s.head}>
        <span className="eyebrow">Log in</span>
        <h1 className={s.title}>Welcome back.</h1>
      </div>

      {notice && <p className={s.notice}>{notice}</p>}

      <div className={s.fields}>
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
          required
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      {logIn.error && (
        <p className={s.error} role="alert">
          {logIn.error}
        </p>
      )}

      <div className={s.actions}>
        <button type="submit" className="btn btn--primary" disabled={logIn.pending}>
          {logIn.pending ? "Logging in…" : "Log in"}
        </button>
        <p className={s.switch}>
          New to Vidya? <Link href={signUpPath()}>Create an account</Link>
        </p>
      </div>
    </form>
  );
}
