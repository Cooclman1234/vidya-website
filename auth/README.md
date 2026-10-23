# @vidya/auth

Who is signed in to Vidya: sign-up, log-in and sessions on Supabase Auth.
Used by the product (`../product`); kept apart so anything else that needs to
know the learner (another app, a server job) uses the same rules.

It is TypeScript source with no build step: the product compiles it
(`transpilePackages` in `product/next.config.ts`) and depends on it as
`"@vidya/auth": "file:../auth"`. Its own dependencies (`@supabase/supabase-js`,
`@supabase/ssr`) live in `auth/node_modules`, so install here first:

```bash
npm install
npm run typecheck
```

## What's in it

| Import | What | Where it runs |
| --- | --- | --- |
| `@vidya/auth` | `AuthUser` and the sign-up and log-in inputs; the ports (`Authenticator`, `SessionReader`, `ProfileEditor`, `AuthEvents`); validation (`checkSignUp`, names, passwords of 8 to 72 characters); `AuthError`, whose messages are meant for the learner; `supabaseConfig` | Anywhere |
| `@vidya/auth/browser` | `createBrowserSupabase`, `SupabaseAuth` | The browser |
| `@vidya/auth/server` | `createServerSupabase` (as the learner, through the request's cookies), `createServiceSupabase` (service role, skips row-level security), `refreshSession` (for a proxy or middleware), `confirmFromLink` (the confirmation email's link) | The server only |

Apps depend on the ports and pick `SupabaseAuth` in their composition root.
Each caller gets only the port it needs: a log-in page an `Authenticator`, a
route check a `SessionReader`.

Nothing here imports React or Next.js: cookies come in through a `CookieJar`
(`getAll`, `setAll`), so it works with any server framework, and it never
ends up with a second copy of React.

## Rules it keeps

- Passwords only ever go to Supabase Auth, which keeps them hashed.
- Sign-up sends `first_name` and `last_name` as user metadata; the database's
  `create_profile` trigger makes the profile from them
  (`product/supabase/migrations`).
- Who is signed in is checked (`getClaims`, which verifies the token), never
  read from the cookie on trust.
- A learner can change their own name (`ProfileEditor.rename`); email changes go
  through Supabase Auth.
