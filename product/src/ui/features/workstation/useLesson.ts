"use client";

import { useEffect, useState } from "react";
import type { TutorModel } from "@/core/chat/Tutor";
import type { LessonPlan } from "@/core/lesson/LessonPlan";
import type { Source } from "@/core/source/Source";
import type { StudySession } from "@/core/study/StudySession";
import { useApp } from "../../di/AppProvider";
import { useLiveQuery } from "../../hooks/useLiveQuery";

const NOT_SET_UP = "The tutor isn’t set up yet: add ANTHROPIC_API_KEY to .env.local and restart the dev server.";

/**
 * A "Teach me the lesson" session's plan. When the lesson has none yet, this
 * works it out as soon as a model can answer, from all of the session's
 * sources and the rest of the course folder (what the lecture may build on),
 * and reports the tutor's thinking while it does.
 */
export function useLesson({
  session,
  sources,
  model,
  modelsReady,
  enabled,
}: {
  session: StudySession;
  /** All of the session's sources: the plan is worked out from every one of them, whole. */
  sources: readonly Source[];
  model: TutorModel | null;
  /** False while the models are still being looked up. */
  modelsReady: boolean;
  /** Only the main chat of a lesson the tutor leads has a plan. */
  enabled: boolean;
}): {
  plan: LessonPlan | null;
  /** The rest of the course folder: the sources the lecture may build on. */
  earlier: readonly Source[];
  /** True while the plan is being worked out. */
  planning: boolean;
  /** The tutor's thinking so far, while planning. */
  progress: string;
  error: string | null;
  retry: () => void;
  replan: () => Promise<void>;
} {
  const app = useApp();
  const query = useLiveQuery(["plans"], ({ lessons }) => lessons.plan(session.id), [session.id]);
  const folder = useLiveQuery(["sources"], ({ sources: all }) => all.inFolder(session.folderId), [session.folderId]);
  const earlier = (folder.data ?? []).filter((source) => !session.sourceIds.includes(source.id));
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const plan = query.data ?? null;
  const loaded = query.status === "ready";
  const missing = enabled && loaded && !plan && folder.status === "ready";

  useEffect(() => {
    if (!missing || error || !modelsReady) return;
    if (!model) {
      setError(NOT_SET_UP);
      return;
    }
    let live = true;
    app.lessons
      .prepare({ session, sources, earlier, modelId: model.id }, (thinking) => live && setProgress(thinking))
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : "The lesson couldn’t be planned."));
    return () => {
      live = false;
    };
    // `sources` is the session's, read once with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app, missing, error, modelsReady, model?.id, session.id, attempt]);

  return {
    plan: enabled ? plan : null,
    earlier,
    planning: missing && !error,
    progress,
    error: missing ? error : null,
    retry: () => {
      setError(null);
      setProgress("");
      setAttempt((n) => n + 1);
    },
    replan: async () => {
      setError(null);
      setProgress("");
      await app.lessons.replan(session.id);
    },
  };
}
