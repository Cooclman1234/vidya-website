"use client";

import type { AuthUser } from "@vidya/auth";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { User } from "@/core/session/Session";
import { loginPath } from "../routes";
import { createAppContainer, type AppContainer } from "./container";

const AppContext = createContext<AppContainer | null>(null);

/**
 * Builds the container once per page load, for the learner the server
 * signed in, and hands it to every view. Signing out (here or in another
 * tab) goes back to the log-in page.
 */
export function AppProvider({ user, children }: { user: AuthUser; children: ReactNode }) {
  const [container] = useState(() => createAppContainer(user));

  useEffect(
    () =>
      container.authEvents.onChange((signedIn) => {
        if (!signedIn) window.location.assign(loginPath());
      }),
    [container],
  );

  return <AppContext.Provider value={container}>{children}</AppContext.Provider>;
}

export function useApp(): AppContainer {
  const container = useContext(AppContext);
  if (!container) throw new Error("useApp must be used inside <AppProvider>.");
  return container;
}

/** The signed-in learner, kept current when they change their name. */
export function useCurrentUser(): User {
  const { session, feed } = useApp();
  return useSyncExternalStore(
    (listener) => feed.subscribe(["account"], listener),
    () => session.currentUser(),
    () => session.currentUser(),
  );
}
