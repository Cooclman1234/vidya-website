import { createId, type Codec, type Id, type Identifiable } from "../shared/types";
import type { FocusMark } from "./SourceFocus";

export type ChatRole = "tutor" | "learner";

/** One turn in one of a session's chats. */
export class ChatMessage implements Identifiable {
  private constructor(
    readonly id: Id,
    readonly sessionId: Id,
    /** Which of the session's chats (a ChatThread id). */
    readonly threadId: string,
    readonly role: ChatRole,
    readonly body: string,
    /** The sources that were in context when this message was written. */
    readonly contextSourceIds: readonly Id[],
    readonly createdAt: Date,
    /**
     * For a question: the source (and page) the learner had open. For a part
     * of an answer: the page that part is about, which the viewer turned to.
     */
    readonly focus: FocusMark | null,
    /** For a tutor's answer: which model wrote it. */
    readonly modelId: string | null,
    /** For a question: the pages the learner attached to point at. */
    readonly attached: readonly FocusMark[],
    /** In a lesson: for the part of an answer that starts a step of the plan, that step (0-based). */
    readonly step: number | null,
    /**
     * In a lesson the tutor leads: a part of an answer the learner hasn't been
     * shown yet. The parts of an answer are shown one at a time ("Continue").
     */
    readonly held: boolean,
    /**
     * For a part of a tutor's answer that explained something: the explanation
     * it is part of, which the server records after the answer (see
     * application/LearningService). Null for every other message.
     */
    readonly explanationId: string | null,
  ) {}

  /** This message, shown to the learner. */
  shown(): ChatMessage {
    if (!this.held) return this;
    return new ChatMessage(
      this.id,
      this.sessionId,
      this.threadId,
      this.role,
      this.body,
      this.contextSourceIds,
      this.createdAt,
      this.focus,
      this.modelId,
      this.attached,
      this.step,
      false,
      this.explanationId,
    );
  }

  static create(p: {
    sessionId: Id;
    threadId: string;
    role: ChatRole;
    body: string;
    contextSourceIds?: readonly Id[];
    focus?: FocusMark | null;
    modelId?: string | null;
    attached?: readonly FocusMark[];
    step?: number | null;
    held?: boolean;
    /** Defaults to now. Parts of one answer are a millisecond apart, to keep their order. */
    createdAt?: Date;
  }): ChatMessage {
    return new ChatMessage(
      createId("msg"),
      p.sessionId,
      p.threadId,
      p.role,
      p.body,
      p.contextSourceIds ?? [],
      p.createdAt ?? new Date(),
      p.focus ?? null,
      p.modelId ?? null,
      p.attached ?? [],
      p.step ?? null,
      p.held ?? false,
      null,
    );
  }

  static restore(p: {
    id: Id;
    sessionId: Id;
    threadId: string;
    role: ChatRole;
    body: string;
    contextSourceIds: readonly Id[];
    createdAt: Date;
    focus?: FocusMark | null;
    modelId?: string | null;
    attached?: readonly FocusMark[];
    step?: number | null;
    held?: boolean;
    explanationId?: string | null;
  }): ChatMessage {
    return new ChatMessage(
      p.id,
      p.sessionId,
      p.threadId,
      p.role,
      p.body,
      p.contextSourceIds,
      p.createdAt,
      p.focus ?? null,
      p.modelId ?? null,
      p.attached ?? [],
      p.step ?? null,
      p.held ?? false,
      p.explanationId ?? null,
    );
  }
}

export interface ChatMessageSnapshot {
  id: Id;
  sessionId: Id;
  threadId: string;
  role: ChatRole;
  body: string;
  contextSourceIds: Id[];
  createdAt: string;
  /** Absent on messages stored before focus was recorded. */
  focus?: FocusMark | null;
  /** Absent on messages stored before models could be picked. */
  modelId?: string | null;
  /** Absent on messages stored before pages could be attached. */
  attached?: FocusMark[];
  /** Absent on messages stored before lessons had plans. */
  step?: number | null;
  /** Absent on messages stored before answers were shown a part at a time. */
  held?: boolean;
  /** Absent on messages stored before explanations were recorded. */
  explanationId?: string | null;
}

export class ChatMessageCodec implements Codec<ChatMessage, ChatMessageSnapshot> {
  encode(m: ChatMessage): ChatMessageSnapshot {
    return {
      id: m.id,
      sessionId: m.sessionId,
      threadId: m.threadId,
      role: m.role,
      body: m.body,
      contextSourceIds: [...m.contextSourceIds],
      createdAt: m.createdAt.toISOString(),
      focus: m.focus,
      modelId: m.modelId,
      attached: [...m.attached],
      step: m.step,
      held: m.held,
      explanationId: m.explanationId,
    };
  }

  decode(s: ChatMessageSnapshot): ChatMessage {
    return ChatMessage.restore({ ...s, createdAt: new Date(s.createdAt) });
  }
}
