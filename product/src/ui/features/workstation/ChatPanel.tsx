"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { ChatMessage } from "@/core/chat/ChatMessage";
import { MainThread, type ChatThread } from "@/core/chat/ChatThread";
import { describeLocation, type FocusMark, type SourceFocus } from "@/core/chat/SourceFocus";
import type { LessonMove, TutorAnswerPart, TutorModel } from "@/core/chat/Tutor";
import type { LessonPlan } from "@/core/lesson/LessonPlan";
import type { Source } from "@/core/source/Source";
import type { StudySession } from "@/core/study/StudySession";
import { useApp } from "../../di/AppProvider";
import { useAction } from "../../hooks/useAction";
import { useLiveQuery } from "../../hooks/useLiveQuery";
import { Icon } from "../../primitives/Icon";
import { Loading } from "../../primitives/StatusBlock";
import { formatTime } from "../../format";
import { FINISH_MESSAGE } from "@/application/LessonService";
import { LessonRoute, PlanningScreen } from "./LessonPlanning";
import { PrerequisiteCheck } from "./PrerequisiteCheck";
import { useLesson } from "./useLesson";
import s from "./ChatPanel.module.css";

/**
 * One of the session's chats (the main lesson/tutorial chat, or extra
 * notes), and the box to ask in. Inactive chats stay mounted but hidden, so a
 * half-written message survives switching tabs.
 *
 * Every question carries the page the learner has open and the pages they
 * ticked, and is marked with them. The tutor answers in parts, one message
 * per page it explains; as each part starts, the source half turns to its
 * page. Clicking any page mark opens that page again.
 *
 * In a lesson the tutor leads ("Teach me the lesson"), the main chat first
 * shows Vidya planning, then checks the student on what the lecture builds on
 * (in place of the chat), goes over what they didn't know yet, and then takes
 * them through the route: on each slide the student reads first, then presses
 * Explain or Next step. The tutor's answers are shown one part at a time
 * ("Continue"). A question stays on the slide, or goes back to an earlier one.
 * A part about another slide turns the viewer there, and it stays there once
 * the answer ends, with a way back to the lesson's slide.
 */
export function ChatPanel({
  session,
  thread,
  context,
  sources,
  focus,
  onJump,
  onTutorShows,
  resumed,
  attached,
  onToggleAttached,
  onSent,
  models,
  model,
  modelsReady,
  onModelChange,
  active,
}: {
  session: StudySession;
  thread: ChatThread;
  /** Sources currently in context. */
  context: readonly Source[];
  /** All of the session's sources. */
  sources: readonly Source[];
  /** What is open in the source half. */
  focus: SourceFocus | null;
  /** The learner clicked a page mark. */
  onJump: (mark: FocusMark) => void;
  /**
   * The tutor turns the source half to this page: `pointing` when a part of
   * its answer is about it, otherwise to the lesson's slide.
   */
  onTutorShows: (mark: FocusMark, pointing?: boolean) => void;
  /** The session had been opened before, so the source half opened where the learner left it. */
  resumed: boolean;
  /** Pages ticked to go with the next question. */
  attached: readonly FocusMark[];
  onToggleAttached: (mark: FocusMark) => void;
  /** The question went out, with the ticked pages. */
  onSent: () => void;
  /** Every model the tutor knows, and the one that will answer. */
  models: readonly TutorModel[];
  model: TutorModel | null;
  /** False while the models are still being looked up. */
  modelsReady: boolean;
  onModelChange: (id: string) => void;
  active: boolean;
}) {
  const app = useApp();
  const [draft, setDraft] = useState("");
  /** The tutor's answer so far, part by part, while it streams in. */
  const [live, setLive] = useState<readonly TutorAnswerPart[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  /** How many parts of the streaming answer have turned the viewer already. */
  const shown = useRef(0);
  /** In a lesson the tutor leads: how many parts of the streaming answer the learner has been shown. */
  const [liveShown, setLiveShown] = useState(1);
  const liveShownRef = useRef(1);

  const history = useLiveQuery(
    ["messages"],
    ({ chat }) => chat.history(session.id, thread.id),
    [session.id, thread.id],
  );
  const total = sources.length;
  const byId = new Map(sources.map((x) => [x.id, x]));
  const titleOf = (id: string) => byId.get(id)?.title;
  // The open page only counts while its source is in context.
  const looking = focus && context.some((x) => x.id === focus.sourceId) ? focus : null;

  const leads = thread.id === MainThread.id && session.mode.tutorLeads;
  const lesson = useLesson({ session, sources, model, modelsReady, enabled: leads });
  const plan = lesson.plan;

  // Parts of an answer the learner hasn't been shown yet stay out of the chat until "Continue".
  const visible = history.data?.filter((message) => !message.held);
  const held = (history.data?.length ?? 0) - (visible?.length ?? 0);

  /** A question, or in a lesson with a plan, a lesson turn. */
  const ask = useAction(async (turn: { question?: string; move?: LessonMove }) => {
    const pointing = attached.flatMap((mark) => {
      const source = byId.get(mark.sourceId);
      return source && mark.location ? [{ source, location: mark.location }] : [];
    });
    setLive([]);
    shown.current = 0;
    setLiveShown(1);
    liveShownRef.current = 1;
    if (turn.question) onSent();
    try {
      if (plan) {
        await app.lessons.teach(
          {
            session,
            move: turn.move ?? "reply",
            threadId: thread.id,
            context,
            sources,
            question: turn.question,
            focus: looking,
            attached: pointing,
            modelId: model?.id,
          },
          setLive,
        );
        // The parts the learner was already shown while the answer came in stay shown.
        await app.chat.reveal(session.id, thread.id, liveShownRef.current - 1);
      } else if (turn.question) {
        await app.chat.ask(
          {
            session,
            threadId: thread.id,
            question: turn.question,
            context,
            focus: looking,
            attached: pointing,
            modelId: model?.id,
          },
          setLive,
        );
      }
    } finally {
      setLive([]);
    }
  });

  // A plan with nothing to check begins by itself (once per visit, so a failure doesn't repeat).
  const begun = useRef(false);
  useEffect(() => {
    if (!plan || plan.started || !plan.check.done || begun.current) return;
    begun.current = true;
    void app.lessons.begin(session.id);
  }, [plan, app, session.id]);

  // The check's answers are judged in parallel, each as soon as they are handed in.
  const [grading, setGrading] = useState<ReadonlySet<number>>(new Set());
  const [gradeErrors, setGradeErrors] = useState<Record<number, string>>({});
  const asked = useRef(new Set<string>());
  const grade = (index: number) => {
    if (!plan) return;
    asked.current.add(`${plan.createdAt.getTime()}:${index}`);
    setGrading((prev) => new Set(prev).add(index));
    setGradeErrors(({ [index]: _, ...rest }) => rest);
    app.lessons
      .checkAnswer({ session, index, earlier: lesson.earlier, modelId: model?.id })
      .catch((e: unknown) =>
        setGradeErrors((prev) => ({ ...prev, [index]: e instanceof Error ? e.message : "This answer couldn’t be checked." })),
      )
      .finally(() =>
        setGrading((prev) => {
          const next = new Set(prev);
          next.delete(index);
          return next;
        }),
      );
  };
  // Handed in but not judged yet (e.g. after a reload): judge them.
  useEffect(() => {
    const results = plan?.check.results;
    if (!plan || !results || plan.check.done) return;
    results.forEach((result, i) => {
      if (!result && !asked.current.has(`${plan.createdAt.getTime()}:${i}`)) grade(i);
    });
  }, [plan]); // eslint-disable-line react-hooks/exhaustive-deps

  // When the lesson moves (on with Next step, or back with the tutor), the source half turns to
  // its slide once the lesson waits on the student again. Not when an answer merely ends: the
  // viewer stays where the tutor's last part left it (it may be an earlier slide it looked back
  // at), with a way back below. A session opened again stays where the learner left it.
  const step = plan?.current;
  const onStep = Boolean(step && !ask.pending && held === 0);
  const stepKey =
    plan && step
      ? `${plan.createdAt.getTime()}:${plan.started}:${plan.position}:${step.sourceId}:${step.location.number}`
      : null;
  const turnedFor = useRef<string | null>(null);
  const firstStep = useRef(true);
  useEffect(() => {
    if (!step || !stepKey) return;
    if (firstStep.current) {
      firstStep.current = false;
      if (resumed) {
        turnedFor.current = stepKey;
        return;
      }
    }
    if (!onStep || turnedFor.current === stepKey) return;
    turnedFor.current = stepKey;
    onTutorShows({ sourceId: step.sourceId, location: step.location });
  }, [stepKey, onStep]); // eslint-disable-line react-hooks/exhaustive-deps
  const backToStep = () => step && onTutorShows({ sourceId: step.sourceId, location: step.location });

  // Turn the source half to each new part's page as the part is shown.
  const liveVisible = useMemo(() => (leads ? live.slice(0, liveShown) : live), [leads, live, liveShown]);
  useEffect(() => {
    const marked = liveVisible.filter((part) => part.shows);
    if (marked.length > shown.current) {
      shown.current = marked.length;
      onTutorShows(marked[marked.length - 1].shows!, true);
    }
  }, [liveVisible, onTutorShows]);

  /** Shows the next part of the tutor's answer, and turns the source half to its page. */
  const continueAnswer = () => {
    if (ask.pending) {
      if (live.length <= liveShown) return;
      liveShownRef.current = liveShown + 1;
      setLiveShown(liveShown + 1);
      return;
    }
    void app.chat.reveal(session.id, thread.id, 1).then(([part]) => {
      if (part?.focus) onTutorShows(part.focus, true);
    });
  };
  // While the answer comes in, a next part can be shown once it has started.
  const canContinue = leads && (ask.pending ? live.length > liveShown : held > 0);

  const count = visible?.length ?? 0;
  useEffect(() => {
    if (!active) return;
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [count, ask.pending, active]);

  // Follow a streaming answer down, unless the learner has scrolled up to read.
  useEffect(() => {
    const el = scroller.current;
    if (!el || live.length === 0) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTop = el.scrollHeight;
  }, [liveVisible]);

  // Grow with the text, up to a limit.
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [draft]);

  const send = () => {
    const question = draft.trim();
    if (!question || ask.pending || lesson.planning) return;
    setDraft("");
    void ask.run({ question });
  };

  // On a slide: Explain (until it has been explained), and Next step, or Finish on the last one.
  const onSlide = Boolean(plan?.started && !ask.pending && held === 0);
  // The viewer is on another slide than the lesson's (the tutor looked back, or the learner browsed).
  const offStep = Boolean(
    onSlide &&
      step &&
      focus &&
      (focus.sourceId !== step.sourceId || focus.location?.number !== step.location.number),
  );
  const explained = Boolean(plan && visible?.some((m) => m.role === "tutor" && m.step === plan.position));
  const finished = Boolean(visible?.some((m) => m.role === "learner" && m.body === FINISH_MESSAGE));
  const explain = () => {
    if (!ask.pending) void ask.run({ move: "explain" });
  };
  const nextStep = () => {
    if (!ask.pending) void app.lessons.advance(session.id);
  };
  const finish = () => {
    if (!ask.pending) void ask.run({ move: "finish" });
  };
  const checkingNow = Boolean(leads && plan && !plan.check.done && plan.prerequisites.length > 0);
  const waiting = lesson.planning || (plan !== null && !plan.started);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const modelLabel = (id: string | null) => (id ? (models.find((m) => m.id === id)?.label ?? id) : undefined);

  if (checkingNow && plan) {
    return (
      <div className={s.chat} role="tabpanel" hidden={!active}>
        <div className={s.scroll}>
          <PrerequisiteCheck
            plan={plan}
            titleOf={(id) => lesson.earlier.find((x) => x.id === id)?.title ?? titleOf(id)}
            onSave={(answers) => void app.lessons.saveAnswers(session.id, answers)}
            onSubmit={(answers) => void app.lessons.submit(session.id, answers)}
            grading={grading}
            errors={gradeErrors}
            onRetry={grade}
            onShow={onTutorShows}
            onBegin={() => void app.lessons.begin(session.id)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={s.chat} role="tabpanel" hidden={!active}>
      {plan?.started && (
        <LessonRoute
          plan={plan}
          titleOf={titleOf}
          onJump={onJump}
          busy={ask.pending}
          onReplan={() => {
            if (window.confirm("Plan the lesson again from the start? The chat so far stays.")) {
              begun.current = false;
              void lesson.replan();
            }
          }}
        />
      )}
      <div ref={scroller} className={s.scroll}>
        <div className={s.thread}>
          {history.status === "loading" && <Loading label="Loading chat" />}
          {visible?.map((message, i) => (
            <Message
              key={message.id}
              message={message}
              tutorName={app.chat.tutorName}
              modelLabel={modelLabel(message.modelId)}
              stepLabel={stepLabel(plan, message.step)}
              titleOf={titleOf}
              onJump={onJump}
              // Under the last part of an explanation the learner has been shown.
              onFeedback={
                message.explanationId && visible[i + 1]?.explanationId !== message.explanationId
                  ? (helped) => app.chat.feedback(message.id, helped)
                  : undefined
              }
            />
          ))}
          {leads && (lesson.planning || lesson.error) && history.status === "ready" && (
            <PlanningScreen progress={lesson.progress} error={lesson.error} onRetry={lesson.retry} />
          )}
          {onSlide && count === 0 && plan?.current && (
            <p className={s.readFirst}>
              Read {describeLocation(plan.current.location).toLowerCase()} on the left. When it’s clear, go on with Next
              step; if it isn’t, press Explain, or ask about it below.
            </p>
          )}
          {ask.pending &&
            (live.length === 0 ? (
              <div className={`${s.message} ${s.tutor}`} aria-live="polite" aria-busy="true">
                <span className={s.who}>{app.chat.tutorName}</span>
                <span className={s.thinking} aria-label="Thinking">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            ) : (
              liveVisible.map((part, i) => (
                <div key={i} className={`${s.message} ${s.tutor}`} aria-live="polite" aria-busy="true">
                  <header className={s.meta}>
                    <span className={s.who}>{app.chat.tutorName}</span>
                    {stepLabel(plan, part.step) && <span className={s.step}>{stepLabel(plan, part.step)}</span>}
                    {part.shows && <PageMark mark={part.shows} title={titleOf(part.shows.sourceId)} onJump={onJump} />}
                  </header>
                  {part.text && <div className={s.text}>{part.text}</div>}
                </div>
              ))
            ))}
        </div>
      </div>

      <form
        className={s.composer}
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className={s.contextRow}>
          <span className={s.contextLabel}>Answering from</span>
          {context.length === 0 ? (
            <span className={s.contextNone}>no sources — tick “Use in chat” on one</span>
          ) : (
            <span className={s.contextList}>
              {context.length === total && total > 1
                ? `all ${total} ${session.kind.label.toLowerCase()} sources`
                : context.map((x) => x.title).join(", ")}
            </span>
          )}
          {looking && (
            <span className={s.looking} title="The page open on the left goes with your question">
              {looking.location && `${describeLocation(looking.location)} · `}
              {titleOf(looking.sourceId)}
            </span>
          )}
        </div>
        {canContinue && (
          <div className={s.lessonRow}>
            <button type="button" className={s.goOn} onClick={continueAnswer}>
              Continue…
              <Icon name="arrow" size={14} />
            </button>
            <span className={s.lessonHint}>or ask about this part below</span>
          </div>
        )}
        {onSlide && plan && !finished && (
          <div className={s.lessonRow}>
            {!explained && (
              <button type="button" className={s.goOn} onClick={explain}>
                Explain
              </button>
            )}
            {!plan.atLastStep ? (
              <button type="button" className={explained ? s.goOn : s.goOnQuiet} onClick={nextStep}>
                Next step
                <Icon name="arrow" size={14} />
              </button>
            ) : (
              !finished && (
                <button type="button" className={s.goOn} onClick={finish}>
                  Finish the lesson
                </button>
              )
            )}
            {offStep && step ? (
              <button type="button" className={s.goOnQuiet} onClick={backToStep}>
                <Icon name="back" size={14} />
                Back to {describeLocation(step.location).toLowerCase()}
              </button>
            ) : (
              <span className={s.lessonHint}>
                {explained ? "or ask about anything so far below" : "or ask about this slide below"}
              </span>
            )}
          </div>
        )}
        {attached.length > 0 && (
          <div className={s.attachedRow}>
            <span className={s.contextLabel}>Pointing at</span>
            <ul className={s.attachedList}>
              {attached.map((mark) => (
                <li key={`${mark.sourceId}:${mark.location?.number}`} className={s.attachedChip}>
                  <button
                    type="button"
                    className={s.attachedOpen}
                    onClick={() => onJump(mark)}
                    title={`Open it: ${titleOf(mark.sourceId) ?? ""}`}
                  >
                    {mark.location && `${describeLocation(mark.location)} · `}
                    {titleOf(mark.sourceId)}
                  </button>
                  <button
                    type="button"
                    className={s.attachedRemove}
                    onClick={() => onToggleAttached(mark)}
                    aria-label={`Remove ${mark.location ? describeLocation(mark.location) : "page"} from this message`}
                  >
                    <Icon name="close" size={11} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className={s.box}>
          <textarea
            ref={input}
            className={s.input}
            rows={1}
            placeholder={waiting ? "The lesson is being prepared…" : thread.placeholder(session)}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label={`Message ${thread.label(session)}`}
          />
          <button
            type="submit"
            className={s.send}
            disabled={!draft.trim() || ask.pending || lesson.planning}
            aria-label="Send"
          >
            <Icon name="send" size={16} />
          </button>
        </div>
        <div className={s.foot}>
          <p className={s.hint}>
            Enter to send · Shift + Enter for a new line
            {ask.error && <span className="error-text"> · {ask.error}</span>}
          </p>
          {models.length > 0 && (
            <label className={s.model} title={model?.description ?? "No model is set up: add an API key to .env.local"}>
              <span className={s.modelLabel}>Model</span>
              <select
                className={s.modelSelect}
                aria-label="Model the tutor answers with"
                value={model?.id ?? ""}
                onChange={(e) => onModelChange(e.target.value)}
                disabled={ask.pending || lesson.planning}
              >
                {!model && (
                  <option value="" disabled>
                    None set up
                  </option>
                )}
                {models.map((m) => (
                  <option key={m.id} value={m.id} disabled={!m.available} title={m.description}>
                    {m.available ? m.label : `${m.label} (needs API key)`}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </form>
    </div>
  );
}

/** "Step 3 of 12" for a part that starts a step of the plan. */
function stepLabel(plan: LessonPlan | null, step: number | null | undefined): string | undefined {
  if (!plan || step === null || step === undefined || step >= plan.steps.length) return undefined;
  return `Step ${step + 1} of ${plan.steps.length}`;
}

function Message({
  message,
  tutorName,
  modelLabel,
  stepLabel,
  titleOf,
  onJump,
  onFeedback,
}: {
  message: ChatMessage;
  tutorName: string;
  /** For a tutor's answer: the model that wrote it. */
  modelLabel?: string;
  /** For the part that starts a step of the lesson's plan. */
  stepLabel?: string;
  /** A source's title, if it is still in the session. */
  titleOf: (id: string) => string | undefined;
  onJump: (mark: FocusMark) => void;
  /** Under the end of an explanation: "That helped" or "Still unclear". */
  onFeedback?: (helped: boolean) => Promise<void>;
}) {
  const tutor = message.role === "tutor";
  // A question's open page, or the page a part of an answer is about.
  const mark = message.focus && titleOf(message.focus.sourceId) ? message.focus : null;
  const pointed = message.attached.filter((m) => titleOf(m.sourceId));
  return (
    <article className={`${s.message} ${tutor ? s.tutor : s.learner}`}>
      <header className={s.meta}>
        <span className={s.who}>{tutor ? tutorName : "You"}</span>
        <time className={s.time} dateTime={message.createdAt.toISOString()}>
          {formatTime(message.createdAt)}
        </time>
        {tutor && modelLabel && <span className={s.time}>· {modelLabel}</span>}
        {stepLabel && <span className={s.step}>{stepLabel}</span>}
        {mark && <PageMark mark={mark} title={titleOf(mark.sourceId)} onJump={onJump} />}
      </header>
      {pointed.length > 0 && (
        <p className={s.pointed}>
          <span className={s.pointedLabel}>Pointing at</span>
          {pointed.map((m) => (
            <PageMark key={`${m.sourceId}:${m.location?.number}`} mark={m} title={titleOf(m.sourceId)} onJump={onJump} />
          ))}
        </p>
      )}
      <div className={s.text}>{message.body}</div>
      {onFeedback && <ExplanationFeedback onFeedback={onFeedback} />}
    </article>
  );
}

/** Whether an explanation helped: an outcome for it, which decides if it can help other students. */
function ExplanationFeedback({ onFeedback }: { onFeedback: (helped: boolean) => Promise<void> }) {
  const [said, setSaid] = useState<"helped" | "unclear" | null>(null);
  const [failed, setFailed] = useState(false);
  const answer = async (helped: boolean) => {
    setSaid(helped ? "helped" : "unclear");
    setFailed(false);
    try {
      await onFeedback(helped);
    } catch {
      setSaid(null);
      setFailed(true);
    }
  };
  if (said) {
    return (
      <p className={s.feedback} role="status">
        {said === "helped" ? "Glad it helped." : "Noted. Ask about the part that’s unclear, and I’ll explain it another way."}
      </p>
    );
  }
  return (
    <div className={s.feedback}>
      <button type="button" className={s.feedbackButton} onClick={() => answer(true)}>
        That helped
      </button>
      <button type="button" className={s.feedbackButton} onClick={() => answer(false)}>
        Still unclear
      </button>
      {failed && <span className={s.feedbackError}>That didn’t go through. Try again.</span>}
    </div>
  );
}

/** "Slide 4 · Lecture 3": opens that page on the left. */
function PageMark({ mark, title, onJump }: { mark: FocusMark; title?: string; onJump: (mark: FocusMark) => void }) {
  return (
    <button
      type="button"
      className={s.mark}
      onClick={() => onJump(mark)}
      title={`Open ${mark.location ? describeLocation(mark.location).toLowerCase() + " of " : ""}“${title ?? ""}”`}
    >
      {mark.location && `${describeLocation(mark.location)} · `}
      {title}
    </button>
  );
}
