"use client";

import { useEffect, useState } from "react";
import { describeLocation, type FocusMark } from "@/core/chat/SourceFocus";
import type { LessonPlan } from "@/core/lesson/LessonPlan";
import s from "./LessonPlanning.module.css";

/**
 * What Vidya is doing, in one sentence, read from the newest part of its
 * thinking: the topic mentioned last wins. Before any thinking comes in, it
 * is still reading the slides.
 */
const STAGES: readonly { says: string; when: RegExp }[] = [
  { says: "Finding what this lecture builds on", when: /earlier|prerequisit|already know|builds on|assum|lecture 0\d/gi },
  { says: "Choosing what to ask you before the lesson", when: /question/gi },
  { says: "Spotting slides that build on each other", when: /\bbuild|animation|reveal/gi },
  { says: "Working out the red thread through the slides", when: /order|route|connect|leads to|thread|story|step/gi },
  { says: "Checking the plan", when: /check|verif|make sure|confirm|account/gi },
  { says: "Writing the plan down", when: /json|writ|compil|format|field/gi },
];
const READING = "Reading the slides and the course’s earlier lectures";
const DEFAULT_STAGE = "Going through the slides one by one";
/** How long a sentence stays before the next can replace it. */
const HOLD_MS = 3000;

/**
 * Shown in the lesson chat before the lesson, while Vidya reads every slide
 * and works out the lesson's plan: its mark, animated, and one sentence on
 * what it is doing, which changes as it goes.
 */
export function PlanningScreen({
  progress,
  error,
  onRetry,
}: {
  progress: string;
  error: string | null;
  onRetry: () => void;
}) {
  const stage = usePlanningStage(progress);

  if (error) {
    return (
      <section className={s.planning} aria-live="polite">
        <span className={s.eyebrow}>The lesson couldn’t be planned</span>
        <p className={s.error}>{error}</p>
        <button type="button" className={s.primary} onClick={onRetry}>
          Try again
        </button>
      </section>
    );
  }

  return (
    <section className={s.planning} aria-busy="true">
      <PlanningMark />
      <h2 className={s.title}>Vidya is planning…</h2>
      <p key={stage} className={s.stage} aria-live="polite">
        {stage}
      </p>
    </section>
  );
}

/** The sentence for the planning screen, held for a moment so it doesn't flicker. */
function usePlanningStage(progress: string): string {
  const latest = progress ? stageOf(progress) : READING;
  const [shown, setShown] = useState({ stage: latest, at: Date.now() });
  useEffect(() => {
    if (latest === shown.stage) return;
    const wait = Math.max(0, HOLD_MS - (Date.now() - shown.at));
    const timer = setTimeout(() => setShown({ stage: latest, at: Date.now() }), wait);
    return () => clearTimeout(timer);
  }, [latest, shown]);
  return shown.stage;
}

function stageOf(progress: string): string {
  const recent = progress.slice(-500);
  let best = { says: DEFAULT_STAGE, at: -1 };
  for (const { says, when } of STAGES) {
    for (const match of recent.matchAll(when)) {
      if (match.index !== undefined && match.index > best.at) best = { says, at: match.index };
    }
  }
  return best.says;
}

/** Vidya's mark, its three strata building up in turn. */
function PlanningMark() {
  return (
    <svg className={s.mark} viewBox="0 0 52 52" aria-hidden="true" focusable="false">
      <rect className={s.stratum} x="0" y="38" width="52" height="14" />
      <rect className={s.stratum} x="0" y="20" width="36" height="14" />
      <rect className={s.stratum} x="0" y="2" width="20" height="14" />
    </svg>
  );
}

/**
 * The lesson's route at the top of the lesson chat: where the lesson is on
 * its plan, and, opened, every step with its slide.
 */
export function LessonRoute({
  plan,
  titleOf,
  onJump,
  onReplan,
  busy,
}: {
  plan: LessonPlan;
  titleOf: (id: string) => string | undefined;
  onJump: (mark: FocusMark) => void;
  onReplan: () => void;
  /** True while the tutor is answering; the plan can't be redone then. */
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = plan.current;
  const total = plan.steps.length;

  return (
    <section className={s.route} aria-label="Lesson route">
      <button type="button" className={s.routeBar} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className={s.routeLabel}>Route</span>
        <span className={s.routeMeter} aria-hidden="true">
          <span style={{ width: `${(Math.max(plan.position + 1, 0) / total) * 100}%` }} />
        </span>
        <span className={s.routeNow}>
          {current ? `Step ${plan.position + 1} of ${total} · ${current.title}` : `${total} steps planned`}
        </span>
        <span className={s.routeToggle}>{open ? "Hide" : "Show"}</span>
      </button>

      {open && (
        <div className={s.routeBody}>
          <p className={s.destination}>{plan.destination}</p>
          {plan.orderNote && <p className={s.orderNote}>{plan.orderNote}</p>}
          <ol className={s.steps}>
            {plan.steps.map((step, i) => {
              const title = titleOf(step.sourceId);
              const state = i < plan.position ? "done" : i === plan.position ? "now" : "next";
              const build = plan.buildOf(i);
              return (
                <li key={`${step.sourceId}:${step.location.number}`} className={s.step} data-state={state}>
                  <span className={s.stepNumber}>{i + 1}</span>
                  <span className={s.stepText}>
                    <span className={s.stepTitle}>{step.title}</span>
                    {build && (
                      <span className={s.stepBuild}>
                        Build · {step.location.unit}s {build.first}–{build.last}
                        {build.about && `: ${build.about}`}
                      </span>
                    )}
                    {step.connection && <span className={s.stepWhy}>{step.connection}</span>}
                  </span>
                  {title && (
                    <button
                      type="button"
                      className={s.stepSlide}
                      onClick={() => onJump({ sourceId: step.sourceId, location: step.location })}
                      title={`Open ${describeLocation(step.location).toLowerCase()} of “${title}”`}
                    >
                      {describeLocation(step.location)}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          <button type="button" className={s.replan} onClick={onReplan} disabled={busy}>
            Plan the lesson again
          </button>
        </div>
      )}
    </section>
  );
}
