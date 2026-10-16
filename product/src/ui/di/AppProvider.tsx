"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { createAppContainer, type AppContainer } from "./container";

const AppContext = createContext<AppContainer | null>(null);

/** Builds the container once per page load and hands it to every view. */
export function AppProvider({ children }: { children: ReactNode }) {
  const [container] = useState(createAppContainer);
  return <AppContext.Provider value={container}>{children}</AppContext.Provider>;
}

export function useApp(): AppContainer {
  const container = useContext(AppContext);
  if (!container) throw new Error("useApp must be used inside <AppProvider>.");
  return container;
}
