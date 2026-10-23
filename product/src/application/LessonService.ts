import type { SourceFocus, SourceLocation } from "@/core/chat/SourceFocus";
import type { LessonMove, Tutor, TutorAnswerPart } from "@/core/chat/Tutor";
import { LessonPlan } from "@/core/lesson/LessonPlan";
import type { Id } from "@/core/shared/types";
import type { Source } from "@/core/source/Source";
import type { StudySession } from "@/core/study/StudySession";
import type { ChatService } from "./ChatService";
import type { LearningLog, LessonPlanRepository } from "./ports";

/** What the learner's messages say for the lesson's buttons. */
export const EXPLAIN_MESSAGE = "Explain this slide, please.";
export const FINISH_MESSAGE = "I'm through the last slide.";

/** A plan being worked out, and who is watching its progress. */
interface Preparing {
  promise: Promise<LessonPlan>;
  /** The tutor's thinking so far. */
  progress: string;
  listeners: Set<(progress: string) => void>;
}

/**
 * "Teach me the lesson": the tutor first works out the lesson's red thread
 * from every page of every source, and what the lecture builds on from the
 * rest of the course folder, and stores it as the lesson's plan. The student
 * is checked on what it builds on: they answer in their own words, and each
 * answer is judged with feedback, which they go through question by question
 * with the slide it is taught on. Then the student goes
 * through the route slide by slide: they read each slide first, and either
 * ask for it to be explained or go on to the next one. A question stays on
 * the current slide, or goes back to an earlier one when that is where the
 * gap is.
 */
export class LessonService {
  private readonly preparing = new Map<Id, Preparing>();
  /** Lesson turns in flight, one per session, so a turn can't be sent twice. */
  private readonly teaching = new Map<Id, Promise<void>>();
  /** Saving the check's results one after another, so parallel results don't overwrite each other. */
  private saving: Promise<void> = Promise.resolve();

  constructor(
    private readonly plans: LessonPlanRepository,
    private readonly tutor: Tutor,
    private readonly chat: ChatService,
    private readonly learning: LearningLog,
  ) {}

  plan(sessionId: Id): Promise<LessonPlan | undefined> {
    return this.plans.get(sessionId);
  }

  /** True while the plan for this session is being worked out. */
  isPreparing(sessionId: Id): boolean {
    return this.preparing.has(sessionId);
  }

  /**
   * Works out and stores the session's plan, from all of its sources (not
   * only those in the chat's context). Calling it again while the plan is
   * being worked out joins that run; `onProgress` sees the tutor's thinking
   * so far each time it grows.
   */
  prepare(
    p: { session: StudySession; sources: readonly Source[]; earlier: readonly Source[]; modelId?: string },
    onProgress?: (progress: string) => void,
  ): Promise<LessonPlan> {
    let run = this.preparing.get(p.session.id);
    if (!run) {
      const listeners = new Set<(progress: string) => void>();
      const promise = this.tutor
        .plan({ session: p.session, sources: p.sources, earlier: p.earlier, modelId: p.modelId }, (progress) => {
          if (run) run.progress = progress;
          listeners.forEach((listener) => listener(progress));
        })
        .then(async (draft) => {
          const plan = LessonPlan.create({ sessionId: p.session.id, modelId: p.modelId, ...draft });
          await this.plans.save(plan);
          return plan;
        })
        .finally(() => this.preparing.delete(p.session.id));
      run = { promise, progress: "", listeners };
      this.preparing.set(p.session.id, run);
    }
    if (onProgress) {
      const listener = onProgress;
      run.listeners.add(listener);
      if (run.progress) listener(run.progress);
      const joined = run;
      joined.promise.finally(() => joined.listeners.delete(listener)).catch(() => {});
    }
    return run.promise;
  }

  /** Keeps the student's answers to the prerequisite questions as they type them. */
  async saveAnswers(sessionId: Id, answers: readonly string[]): Promise<void> {
    const plan = await this.plans.get(sessionId);
    if (plan && !plan.check.results) await this.plans.save(plan.withAnswers(answers));
  }

  /** Hands the answers in: from now on they are judged, one by one, and can't be changed. */
  async submit(sessionId: Id, answers: readonly string[]): Promise<void> {
    const plan = await this.plans.get(sessionId);
    if (!plan) throw new Error("This lesson has no plan yet.");
    if (answers.some((answer) => !answer.trim())) throw new Error("Answer every question first.");
    await this.plans.save(plan.submitted(answers));
  }

  /**
   * Has the tutor judge answer `index`, with feedback, and keeps the result.
   * Answers are judged in parallel; their results are saved one at a time.
   */
  async checkAnswer(p: { session: StudySession; index: number; earlier: readonly Source[]; modelId?: string }): Promise<void> {
    const plan = await this.plans.get(p.session.id);
    if (!plan?.check.results) throw new Error("The answers haven't been handed in yet.");
    const result = await this.tutor.checkAnswer({ session: p.session, plan, index: p.index, earlier: p.earlier, modelId: p.modelId });
    const save = this.saving.then(async () => {
      const latest = await this.plans.get(p.session.id);
      if (latest && latest.createdAt.getTime() === plan.createdAt.getTime()) {
        await this.plans.save(latest.withResult(p.index, result));
      }
    });
    this.saving = save.catch(() => {});
    await save;
  }

  /** Begins the lesson after the check's review (or at once, when there was nothing to check): the first slide. */
  async begin(sessionId: Id): Promise<void> {
    const plan = await this.plans.get(sessionId);
    if (!plan || plan.started) return;
    await this.plans.save(plan.checked().at(0));
  }

  /** "Next step": the student understood the slide; on to the next one, without the tutor. */
  async advance(sessionId: Id): Promise<LessonPlan | undefined> {
    const plan = await this.plans.get(sessionId);
    if (!plan || !plan.started || plan.atLastStep) return plan;
    const next = plan.at(plan.position + 1);
    await this.plans.save(next);
    // Going on without asking more: the explanation of the step left behind worked.
    void this.learning.nextStep(sessionId).catch(() => {});
    return next;
  }

  /** Throws the plan away, so the next lesson turn works it out again. */
  async replan(sessionId: Id): Promise<void> {
    await this.plans.remove(sessionId);
  }

  /**
   * One lesson turn in the main chat (see LessonMove). The plan's position
   * follows the last step the tutor started in its answer, if any: forward
   * when it explains, back when it goes back to an earlier slide.
   */
  teach(
    p: {
      session: StudySession;
      move: LessonMove;
      threadId: string;
      /** The sources in the chat's context; a "reply" draws on them. */
      context: readonly Source[];
      /** All of the session's sources; the other moves draw on all of them. */
      sources: readonly Source[];
      /** For a "reply": what the learner wrote. */
      question?: string;
      focus?: SourceFocus | null;
      attached?: readonly { source: Source; location: SourceLocation }[];
      modelId?: string;
    },
    onUpdate?: (soFar: readonly TutorAnswerPart[]) => void,
  ): Promise<void> {
    const running = this.teaching.get(p.session.id);
    if (running) return running;
    const turn = this.turn(p, onUpdate).finally(() => this.teaching.delete(p.session.id));
    this.teaching.set(p.session.id, turn);
    return turn;
  }

  private async turn(
    p: Parameters<LessonService["teach"]>[0],
    onUpdate?: (soFar: readonly TutorAnswerPart[]) => void,
  ): Promise<void> {
    const plan = await this.plans.get(p.session.id);
    if (!plan) throw new Error("This lesson has no plan yet.");
    const { move } = p;

    const question = move === "explain" ? EXPLAIN_MESSAGE : move === "finish" ? FINISH_MESSAGE : (p.question ?? "");
    const context = move === "reply" ? p.context : p.sources;
    const parts = await this.chat.ask(
      {
        session: p.session,
        threadId: p.threadId,
        question,
        context,
        focus: move === "reply" ? p.focus : null,
        attached: move === "reply" ? p.attached : [],
        modelId: p.modelId,
        lesson: { plan, move },
        seen: p.focus,
      },
      onUpdate,
    );

    if (!parts) return; // the tutor failed; the plan stays where it was

    // The last step the tutor started: the one after it, or an earlier one it went back to.
    const started = parts.flatMap((part) => (part.step === undefined ? [] : [part.step]));
    if (started.length === 0) return;
    const position = started[started.length - 1];
    // The plan may have changed (e.g. thrown away) while the tutor answered.
    const latest = await this.plans.get(p.session.id);
    if (latest && latest.createdAt.getTime() === plan.createdAt.getTime() && position !== latest.position) {
      await this.plans.save(latest.at(position));
    }
  }
}
