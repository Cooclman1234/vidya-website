/**
 * Server only: what the learning services depend on. The store writes as the
 * service role (learners may not write the shared tree, the library of
 * explanations or what is learnt about them); the judge is a model.
 */
import type {
  CheckVerdict,
  ConceptPath,
  ExplanationDraft,
  Outcome,
  OutcomeSignal,
  SharedExplanation,
} from "@/core/learning/learning";

/** The latest explanation in a chat, as the next turn needs it. */
export interface RecentExplanation {
  id: string;
  situation: string;
  language: string;
  conceptIds: string[];
  /** The concepts' names, for the judge. */
  concepts: string[];
  body: string;
  /** Whether its learner already said how it landed. */
  judged: boolean;
}

export interface ConceptTree {
  /** Places a path in the tree, reusing every node whose name matches; the concept's id. */
  place(path: ConceptPath): Promise<string>;
  /** Links each pair; links that exist already are left as they are. */
  link(pairs: readonly { fromId: string; toId: string }[], kind: "builds-on" | "related"): Promise<void>;
  /** The top levels of the tree, one "Field › Area" per line, for prompts to reuse names from. */
  outline(limit: number): Promise<string[]>;
}

export interface LearningStore {
  /** Whether the session is this learner's (ids come from the browser). */
  ownsSession(userId: string, sessionId: string): Promise<boolean>;
  latestExplanation(userId: string, sessionId: string, threadId?: string): Promise<RecentExplanation | null>;
  explanationOfMessage(userId: string, messageId: string): Promise<string | null>;
  /** Shared explanations by id (the ones a turn offered the tutor), in no particular order. */
  sharedByIds(ids: readonly string[]): Promise<SharedExplanation[]>;
  addExplanation(
    userId: string,
    e: {
      sessionId: string;
      body: string;
      draft: ExplanationDraft;
      explains: string[];
      assumes: string[];
      taughtIn: string | null;
      modelId: string | null;
      basedOn: string | null;
    },
  ): Promise<string>;
  /** Marks the messages of a tutor's answer as parts of the explanation. */
  linkMessages(userId: string, messageIds: readonly string[], explanationId: string): Promise<void>;
  addOutcome(
    userId: string,
    o: { explanationId: string; outcome: Outcome; signal: OutcomeSignal; messageId?: string | null },
  ): Promise<void>;
  addCharacteristics(
    userId: string,
    rows: readonly {
      kind: CheckVerdict | "insecure" | "learns-best" | "prefers";
      conceptId: string | null;
      statement: string;
      confidence: number | null;
      origin: "tutor" | "check" | "learner";
      sessionId: string | null;
      messageId?: string | null;
    }[],
  ): Promise<void>;
  /** Works the learner's knowledge graph out again from their characteristics and outcomes. */
  rebuildKnowledge(userId: string): Promise<void>;
  findExplanations(
    userId: string,
    q: { conceptIds: readonly string[]; situation: string | null; language: string | null; limit: number },
  ): Promise<SharedExplanation[]>;
}

/** What the judge is shown about one tutor turn. */
export interface TurnToJudge {
  sessionTitle: string;
  question: string;
  answer: string;
  /** The page the learner had open, if any: what the answer may be another angle on. */
  page: { label: string; text: string } | null;
  /** The explanation just before this turn, to say how the learner's message shows it landed. */
  previous: RecentExplanation | null;
  /** Whether the tutor went back to an earlier slide this turn. */
  wentBack: boolean;
  /** Shared explanations the tutor was given as examples, in order. */
  offered: readonly SharedExplanation[];
  /** The top of the concept tree, to reuse names from. */
  outline: readonly string[];
}

export interface TurnJudgement {
  /** How the previous explanation landed, when this turn shows it; null when it doesn't. */
  previous: { outcome: Outcome; signal: "follow-up" | "went-back" } | null;
  /** Null when the answer explained nothing (a greeting, "let's go on", a quick fact). */
  explanation: (ExplanationDraft & { basedOn: number | null }) | null;
}

export interface TurnJudge {
  judge(turn: TurnToJudge): Promise<TurnJudgement>;
}
