"use client";

import { useEffect, useRef, useState } from "react";
import { describeLocation, type FocusMark } from "@/core/chat/SourceFocus";
import type { LessonPlan, PrerequisiteResult } from "@/core/lesson/LessonPlan";
import { Icon } from "../../primitives/Icon";
import s from "./PrerequisiteCheck.module.css";

const VERDICT: Record<PrerequisiteResult["verdict"], string> = {
  understood: "Understood",
  partly: "Partly",
  missing: "Not yet",
};

/**
 * Before a "Teach me the lesson" session's first slide: the student is
 * checked on what the lecture builds on, in place of the lesson chat.
 *
 * First they answer, one open question at a time, in their own words (no
 * choices to pick from). Then they go through their answers one by one: the
 * question, their answer, and Vidya's feedback on it as it comes in, with the
 * slide where the concept is taught open on the left. Then the lesson begins.
 */
export function PrerequisiteCheck({
  plan,
  titleOf,
  onSave,
  onSubmit,
  grading,
  errors,
  onRetry,
  onShow,
  onBegin,
}: {
  plan: LessonPlan;
  /** A source's title, for where a concept is taught. */
  titleOf: (id: string) => string | undefined;
  /** Keeps the answers so far. */
  onSave: (answers: readonly string[]) => void;
  /** Hands the answers in, to be judged. */
  onSubmit: (answers: readonly string[]) => void;
  /** The questions whose answers are being judged right now. */
  grading: ReadonlySet<number>;
  /** Why judging an answer failed, by question. */
  errors: Readonly<Record<number, string>>;
  onRetry: (index: number) => void;
  /** Opens the slide where a question's concept is taught, on the left. */
  onShow: (mark: FocusMark) => void;
  /** Begins the lesson, after the review. */
  onBegin: () => void;
}) {
  const questions = plan.prerequisites;
  const results = plan.check.results;
  const [answers, setAnswers] = useState<string[]>(() => questions.map((_, i) => plan.check.answers[i] ?? ""));
  const [index, setIndex] = useState(() => {
    if (results) return 0;
    const open = answers.findIndex((answer) => !answer.trim());
    return open === -1 ? questions.length - 1 : open;
  });
  const box = useRef<HTMLTextAreaElement>(null);
  const reviewing = Boolean(results);

  // Back to the first question when the answers are handed in, for the review.
  useEffect(() => {
    if (reviewing) setIndex(0);
  }, [reviewing]);

  useEffect(() => {
    box.current?.focus();
  }, [index]);

  // While reviewing, the left side shows the slide where this question's concept is taught.
  const taught = questions[index]?.taughtIn;
  useEffect(() => {
    if (reviewing && taught) onShow({ sourceId: taught.sourceId, location: taught.location });
  }, [reviewing, taught?.sourceId, taught?.location.number]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the answers as they are typed (a moment after the student stops), so a reload loses nothing.
  const typed = useRef(false);
  useEffect(() => {
    if (!typed.current) return;
    const timer = setTimeout(() => onSave(answers), 500);
    return () => clearTimeout(timer);
  }, [answers]); // eslint-disable-line react-hooks/exhaustive-deps

  const item = questions[index];
  if (!item) return null;
  const last = index === questions.length - 1;
  const progress = (
    <div className={s.progress} aria-label={`Question ${index + 1} of ${questions.length}`}>
      {questions.map((_, i) => (
        <span
          key={i}
          data-state={i === index ? "now" : results ? (results[i]?.verdict ?? "open") : answers[i]?.trim() ? "done" : "open"}
        />
      ))}
      <span className={s.count}>
        Question {index + 1} of {questions.length}
      </span>
    </div>
  );

  if (results) {
    const result = results[index];
    const judged = results.every(Boolean);
    const where = item.taughtIn
      ? `${titleOf(item.taughtIn.sourceId) ?? "An earlier lecture"}, ${describeLocation(item.taughtIn.location).toLowerCase()}`
      : null;
    return (
      <section className={s.check} aria-label="Your answers, one by one">
        <span className={s.eyebrow}>Before we start · your answers, one by one</span>
        {progress}
        <div className={s.card}>
          <span className={s.concept}>{item.concept}</span>
          <p className={s.question}>{item.question}</p>
          <div className={s.yours}>
            <span className={s.label}>Your answer</span>
            <p className={s.answerText}>{plan.check.answers[index]}</p>
          </div>
          <div className={s.feedback} data-verdict={result?.verdict} aria-live="polite">
            <div className={s.feedbackHead}>
              <span className={s.label}>Vidya’s feedback</span>
              {result && <span className={s.verdict}>{VERDICT[result.verdict]}</span>}
            </div>
            {result ? (
              <p key={index} className={s.feedbackText}>
                {result.feedback || result.note}
              </p>
            ) : errors[index] ? (
              <p className="error-text">
                {errors[index]}{" "}
                <button type="button" className={s.link} onClick={() => onRetry(index)}>
                  Try again
                </button>
              </p>
            ) : (
              <p className={s.reading}>
                <span className={s.dots} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                Vidya is reading your answer{grading.has(index) ? "…" : ""}
              </p>
            )}
          </div>
          <p className={s.where}>
            {where ? (
              <>
                <Icon name="file" size={13} /> On the left: {where}
              </>
            ) : (
              <>Not in this course’s folder; it is taught in {item.taughtWhere || "an earlier course"}.</>
            )}
          </p>
        </div>
        <div className={s.actions}>
          <button type="button" className={s.secondary} onClick={() => setIndex(index - 1)} disabled={index === 0}>
            Back
          </button>
          {last ? (
            <button
              type="button"
              className={s.primary}
              onClick={onBegin}
              disabled={!judged}
              title={judged ? undefined : "Vidya is still reading your answers"}
            >
              Start the lesson
              <Icon name="arrow" size={14} />
            </button>
          ) : (
            <button type="button" className={s.primary} onClick={() => setIndex(index + 1)}>
              Next question
              <Icon name="arrow" size={14} />
            </button>
          )}
        </div>
      </section>
    );
  }

  const answer = answers[index] ?? "";
  const set = (value: string) => {
    typed.current = true;
    setAnswers((prev) => prev.map((a, i) => (i === index ? value : a)));
  };
  const go = (to: number) => {
    onSave(answers);
    setIndex(to);
  };

  return (
    <section className={s.check} aria-label="What this lecture builds on">
      <span className={s.eyebrow}>Before we start · what this lecture builds on</span>
      <p className={s.lead}>
        Answer each question in your own words; a few sentences is enough. If you don’t know, say so, and what you
        think: that’s what this is for. Then you go through your answers one by one, with feedback.
      </p>
      {progress}
      <div className={s.card}>
        <span className={s.concept}>{item.concept}</span>
        <p className={s.question}>{item.question}</p>
        <textarea
          ref={box}
          className={s.answer}
          rows={5}
          value={answer}
          placeholder="Your answer, in your own words…"
          onChange={(e) => set(e.target.value)}
          aria-label={`Your answer to: ${item.question}`}
        />
      </div>
      <div className={s.actions}>
        <button type="button" className={s.secondary} onClick={() => go(index - 1)} disabled={index === 0}>
          Back
        </button>
        {last ? (
          <button
            type="button"
            className={s.primary}
            onClick={() => onSubmit(answers)}
            disabled={answers.some((a) => !a.trim())}
            title={answers.some((a) => !a.trim()) ? "Answer every question first" : undefined}
          >
            Hand in my answers
          </button>
        ) : (
          <button type="button" className={s.primary} onClick={() => go(index + 1)} disabled={!answer.trim()}>
            Next
            <Icon name="arrow" size={14} />
          </button>
        )}
      </div>
    </section>
  );
}
