"use client";

import { useEffect, useState } from "react";
import type { TutorModel } from "@/core/chat/Tutor";
import { useApp } from "../../di/AppProvider";
import { useLiveQuery } from "../../hooks/useLiveQuery";

/**
 * The models the tutor knows, and the one that will answer: the learner's
 * pick, remembered in this browser, or the default (the first) when the pick
 * isn't available. Null when no model is available at all.
 */
export function useTutorModel(): {
  models: readonly TutorModel[];
  model: TutorModel | null;
  loading: boolean;
  choose: (id: string) => void;
} {
  const app = useApp();
  const query = useLiveQuery([], ({ chat }) => chat.models(), []);
  const [picked, setPicked] = useState<string | undefined>(undefined);

  // Read after mount, so the server render and the first client render agree.
  useEffect(() => setPicked(app.chat.preferredModel()), [app]);

  const models = query.data ?? [];
  const usable = models.filter((m) => m.available);
  return {
    models,
    model: usable.find((m) => m.id === picked) ?? usable[0] ?? null,
    loading: query.status === "loading",
    choose: (id) => {
      app.chat.setPreferredModel(id);
      setPicked(id);
    },
  };
}
