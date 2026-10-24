/**
 * The interfaces the application services depend on (dependency inversion).
 * Infrastructure provides implementations; the composition root picks them.
 * Today they are backed by Supabase (Postgres and Storage); another backend
 * means new implementations of these, and no service or UI code changes.
 */
import type { ChatMessage } from "@/core/chat/ChatMessage";
import type { AnswerReceipt } from "@/core/chat/Tutor";
import type { Folder } from "@/core/folder/Folder";
import type { LessonPlan } from "@/core/lesson/LessonPlan";
import type { Id, Identifiable } from "@/core/shared/types";
import type { Source } from "@/core/source/Source";
import type { SessionPlace, StudySession } from "@/core/study/StudySession";

/**
 * One collection of the signed-in learner's records. Queries are named
 * (`inFolder`, `many`), so every implementation can answer them in its own
 * query language.
 */
export interface Repository<T extends Identifiable> {
  all(): Promise<T[]>;
  get(id: Id): Promise<T | undefined>;
  save(item: T): Promise<void>;
  saveMany(items: readonly T[]): Promise<void>;
  remove(id: Id): Promise<void>;
}

/*
 * Removing a record removes what belongs to it, as part of the contract
 * (Postgres does it with cascades):
 *   a folder   -> its sources and sessions
 *   a source   -> its place in every session that used it
 *   a session  -> its chats' messages and its lesson plan
 * Files in the BlobStore are not records: the services remove those.
 */

export type FolderRepository = Repository<Folder>;

export interface SourceRepository extends Repository<Source> {
  /** Newest first. */
  inFolder(folderId: Id): Promise<Source[]>;
  countInFolder(folderId: Id): Promise<number>;
  /** The sources with these ids, in no particular order; ids that are gone are left out. */
  many(ids: readonly Id[]): Promise<Source[]>;
}

export interface StudySessionRepository extends Repository<StudySession> {
  /** Newest first. */
  inFolder(folderId: Id): Promise<StudySession[]>;
  countInFolder(folderId: Id): Promise<number>;
  /** Writes only where the learner left the session; nothing else changes, so nothing is told. */
  keepPlace(id: Id, place: SessionPlace): Promise<void>;
}

export interface ChatMessageRepository extends Repository<ChatMessage> {
  /** Oldest first. */
  inThread(sessionId: Id, threadId: string): Promise<ChatMessage[]>;
}

/** Lesson plans, stored under their session's id. */
export type LessonPlanRepository = Repository<LessonPlan>;

/**
 * Stores the raw bytes of uploaded files, keyed by source id, and next to each
 * file what was worked out from it once (see `readingKey`).
 */
export interface BlobStore {
  put(key: string, blob: Blob): Promise<void>;
  get(key: string): Promise<Blob | undefined>;
  remove(key: string): Promise<void>;
}

/** Where the tutor's reading of a file (each page's text, layout and picture) is kept. */
export function readingKey(sourceId: Id): string {
  return `${sourceId}.reading.json`;
}

/**
 * Tells the server how the learner is getting on, so it can keep what worked
 * (see application/learning). Best effort: a failure here never stops the
 * lesson, so callers don't wait on it.
 */
export interface LearningLog {
  /** A tutor's answer was saved: keep it as an explanation if it explained something. */
  answered(turn: {
    session: StudySession;
    threadId: string;
    question: string;
    receipt: AnswerReceipt;
    messageIds: readonly Id[];
    questionMessageId: Id | null;
    page: { label: string; text: string } | null;
    wentBack: boolean;
  }): Promise<void>;
  /** The learner went on to the next step: the explanation before counts as understood. */
  nextStep(sessionId: Id): Promise<void>;
  /** "That helped" or "Still unclear" on a part of an explanation. */
  feedback(messageId: Id, helped: boolean): Promise<void>;
}

/** Small per-browser settings, such as which model the tutor answers with. */
export interface Preferences {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
}

/** What the UI can listen to for changes: the collections, and the signed-in learner. */
export type Topic = "folders" | "sources" | "sessions" | "messages" | "plans" | "account";

/** Lets views re-read when data they show has changed (observer). */
export interface ChangeFeed {
  publish(topic: Topic): void;
  subscribe(topics: readonly Topic[], listener: () => void): () => void;
}
