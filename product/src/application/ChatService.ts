import { ChatMessage } from "@/core/chat/ChatMessage";
import type { ChatThread } from "@/core/chat/ChatThread";
import type { SourceFocus, SourceLocation } from "@/core/chat/SourceFocus";
import { TutorError, type Tutor, type TutorAnswerPart, type TutorModel } from "@/core/chat/Tutor";
import type { Registry } from "@/core/shared/Registry";
import type { Id } from "@/core/shared/types";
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
      this.threads.all().map((thread) =>
        ChatMessage.create({
          sessionId: session.id,
          threadId: thread.id,
          role: "tutor",
          body: thread.openingMessage(session, sources),
          contextSourceIds,
        }),
      ),
    );
  }

  /**
   * Records the learner's question in a thread, then the tutor's answer: one
   * message per part, each marked with the page it is about. The page the
   * learner has open goes along only if its source is in context; pages they
   * attached always go along. `onUpdate` sees the answer as it streams in,
   * before it is saved.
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
    },
    onUpdate?: (soFar: readonly TutorAnswerPart[]) => void,
  ): Promise<void> {
    const question = p.question.trim();
    if (!question) return;

    const thread = this.threads.get(p.threadId);
    const contextSourceIds = p.context.map((s) => s.id);
    const focus = p.focus && contextSourceIds.includes(p.focus.sourceId) ? p.focus : null;
    const attached = p.attached ?? [];
    const history = await this.history(p.session.id, thread.id);
    const base = { sessionId: p.session.id, threadId: thread.id, contextSourceIds };

    await this.messages.save(
      ChatMessage.create({
        ...base,
        role: "learner",
        body: question,
        focus: focus && { sourceId: focus.sourceId, location: focus.location },
        attached: attached.map((a) => ({ sourceId: a.source.id, location: a.location })),
      }),
    );

    let parts: TutorAnswerPart[];
    /** Only a real answer is credited to the model; error notes aren't. */
    let answeredBy: string | undefined;
    try {
      parts = await this.tutor.respond(
        { session: p.session, thread, sources: p.context, focus, attached, history, question, modelId: p.modelId },
        onUpdate,
      );
      answeredBy = p.modelId;
    } catch (error) {
      const text =
        error instanceof TutorError ? error.message : "Something went wrong while answering. Try asking again.";
      parts = [{ text, shows: null }];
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
          createdAt: new Date(now + i),
        }),
      ),
    );
  }

  clear(sessionId: Id): Promise<void> {
    return this.messages.removeWhere((m) => m.sessionId === sessionId);
  }
}
