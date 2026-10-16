"use client";

import { useEffect, useRef, useState, type DependencyList } from "react";
import type { Topic } from "@/application/ports";
import type { AppContainer } from "../di/container";
import { useApp } from "../di/AppProvider";

export type LiveQuery<T> =
  | { status: "loading"; data: undefined }
  | { status: "ready"; data: T }
  | { status: "error"; data: undefined; error: Error };

/**
 * Runs `load` after mount and again whenever one of `topics` changes, so a
 * view always shows what is stored. Data is read only on the client — the
 * server render and the first client render both show the loading state,
 * which keeps hydration consistent.
 */
export function useLiveQuery<T>(
  topics: readonly Topic[],
  load: (app: AppContainer) => Promise<T>,
  deps: DependencyList,
): LiveQuery<T> {
  const app = useApp();
  const [state, setState] = useState<LiveQuery<T>>({ status: "loading", data: undefined });
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let cancelled = false;
    let run = 0;

    const refresh = () => {
      const current = ++run;
      loadRef
        .current(app)
        .then((data) => {
          if (!cancelled && current === run) setState({ status: "ready", data });
        })
        .catch((error: unknown) => {
          if (!cancelled && current === run) {
            setState({
              status: "error",
              data: undefined,
              error: error instanceof Error ? error : new Error(String(error)),
            });
          }
        });
    };

    refresh();
    const unsubscribe = app.feed.subscribe(topics, refresh);
    return () => {
      cancelled = true;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app, topics.join(","), ...deps]);

  return state;
}
