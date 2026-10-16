"use client";

import { useCallback, useState } from "react";

export type ActionResult<R> = { ok: true; value: R } | { ok: false };

/**
 * Wraps an async user action (save, delete, upload) with a pending flag and a
 * readable error, so every form handles failure the same way.
 */
export function useAction<Args extends unknown[], R>(action: (...args: Args) => Promise<R>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (...args: Args): Promise<ActionResult<R>> => {
      setPending(true);
      setError(null);
      try {
        return { ok: true, value: await action(...args) };
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
        return { ok: false };
      } finally {
        setPending(false);
      }
    },
    [action],
  );

  return { run, pending, error, clearError: () => setError(null) };
}
