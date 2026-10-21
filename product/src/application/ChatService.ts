import { ChatMessage } from "@/core/chat/ChatMessage";
import type { ChatThread } from "@/core/chat/ChatThread";
import type { SourceFocus, SourceLocation } from "@/core/chat/SourceFocus";
import { TutorError, type LessonMove, type Tutor, type TutorAnswerPart, type TutorModel } from "@/core/chat/Tutor";
import type { Registry } from "@/core/shared/Registry";
import type { Id } from "@/core/shared/types";
import type { LessonPlan } from "@/core/lesson/LessonPlan";
import type { Source } from "@/core/source/Source";
import type { StudySession } from "@/core/study/StudySession";
import type { ChatMessageRepository, Preferences } from "./ports";

const MODEL_PREFERENCE = "tutor-model";

/** The conversations inside a session's workstation, one per chat thread. */
export class ChatService {
  constructor(
    private readonly messages: ChatMessageRepository,
    private readonly tutor: Tutor,
    readonly threads: Registry<ChatThread>,
    private readonly preferences: Preferences,
  ) {}

  get tutorName(): string {
    return this.tutor.name;
  }

  /** Every model the tutor knows, the default first; some may not be available. */
  models(): Promise<readonly TutorModel[]> {
    return this.tutor.models();
  }

  /** The model the learner last picked, if they have picked one. */
  preferredModel(): string | undefined {
    return this.preferences.get(MODEL_PREFERENCE);
  }

  setPreferredModel(modelId: string): void {
    this.preferences.set(MODEL_PREFERENCE, modelId);
  }

  history(sessionId: Id, threadId: string): Promise<ChatMessage[]> {
    return this.messages.inThread(sessionId, threadId);
  }

  /** Writes each thread's opening message into a new session's chats. */
  async open(session: StudySession, sources: readonly Source[]): Promise<void> {
    const contextSourceIds = sources.map((s) => s.id);
    await this.messages.saveMany(
      this.threads.all().flatMap((thread) => {
        const body = thread.openingMessage(session, sources);
        return body === null
          ? []
          : [ChatMessage.create({ sessionId: session.id, threadId: thread.id, role: "tutor", body, contextSourceIds })];
      }),
    );
  }

  /**
   * Records the learner's question in a thread, then the tutor's answer: one
   * message per part, each marked with the page it is about. The page the
   * learner has open goes along only if its source is in context; pages they
   * attached always go along. `onUpdate` sees the answer as it streams in,
   * before it is saved. Resolves with the answer's parts, or null when the
   * tutor failed and an error note was written instead.
   */
  async ask(
    p: {
      session: StudySession;
      threadId: string;
      question: string;
      context: readonly Source[];
      focus?: SourceFocus | null;
      /** Pages the learner attached to point at. */
      attached?: readonly { source: Source; location: SourceLocation }[];
      /** Which model answers; the tutor's default when absent. */
      modelId?: string;
      /** In a lesson the tutor leads: its plan, and what this turn does with it. */
      lesson?: { plan: LessonPlan; move: LessonMove };
      /**
       * What goes in the chat as the learner's message, when it isn't the
       * question itself (e.g. "Got it, go on"); null records none, as when
       * the tutor opens the lesson on its own.
       */
      learner?: string | null;
    },
    onUpdate?: (soFar: readonly TutorAnswerPart[]) => void,
  ): Promise<TutorAnswerPart[] | null> {
    const question = p.question.trim();
    if (!question) return null;

    const thread = this.threads.get(p.threadId);
    const contextSourceIds = p.context.map((s) => s.id);
    const focus = p.focus && contextSourceIds.includes(p.focus.sourceId) ? p.focus : null;
    const attached = p.attached ?? [];
    const history = await this.history(p.session.id, thread.id);
    const base = { sessionId: p.session.id, threadId: thread.id, contextSourceIds };

    // Whatever the tutor said but the learner hasn't been shown yet goes in the chat
    // before their message: the tutor will take it as said.
    await this.reveal(p.session.id, thread.id);

    const said = p.learner === undefined ? question : p.learner;
    if (said) {
      await this.messages.save(
        ChatMessage.create({
          ...base,
          role: "learner",
          body: said,
          focus: focus && { sourceId: focus.sourceId, location: focus.location },
          attached: attached.map((a) => ({ sourceId: a.source.id, location: a.location })),
        }),
      );
    }

    let parts: TutorAnswerPart[];
    /** Only a real answer is credited to the model; error notes aren't. */
    let answeredBy: string | undefined;
    let failed = false;
    try {
      parts = await this.tutor.respond(
        {
          session: p.session,
          thread,
          sources: p.context,
          focus,
          attached,
          history,
          question,
          modelId: p.modelId,
          lesson: p.lesson,
        },
        onUpdate,
      );
      answeredBy = p.modelId;
    } catch (error) {
      const text =
        error instanceof TutorError ? error.message : "Something went wrong while answering. Try asking again.";
      parts = [{ text, shows: null }];
      failed = true;
    }

    const now = Date.now();
    await this.messages.saveMany(
      parts.map((part, i) =>
        ChatMessage.create({
          ...base,
          role: "tutor",
          body: part.text,
          focus: part.shows,
          modelId: answeredBy,
          step: part.step,
          // In a lesson the tutor leads, the learner is shown the answer one part at a time.
          held: Boolean(p.lesson) && i > 0,
          createdAt: new Date(now + i),
        }),
      ),
    );
    return failed ? null : parts;
  }

  /**
   * Shows the learner the next `count` parts of the tutor's answer they
   * haven't been shown yet (all of them when absent). Resolves with the parts
   * now shown, in order.
   */
  async reveal(sessionId: Id, threadId: string, count = Infinity): Promise<ChatMessage[]> {
    if (count <= 0) return [];
    const held = (await this.history(sessionId, threadId)).filter((m) => m.held).slice(0, count);
    if (held.length === 0) return [];
    const shown = held.map((m) => m.shown());
    await this.messages.saveMany(shown);
    return shown;
  }

  clear(sessionId: Id): Promise<void> {
    return this.messages.removeWhere((m) => m.sessionId === sessionId);
  }
}
