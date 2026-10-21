/**
 * The interfaces the application services depend on (dependency inversion).
 * Infrastructure provides implementations; the composition root picks them.
 * Swapping localStorage for a real API means writing new implementations of
 * these — no service or UI code changes.
 */
import type { ChatMessage } from "@/core/chat/ChatMessage";
import type { Folder } from "@/core/folder/Folder";
import type { LessonPlan } from "@/core/lesson/LessonPlan";
import type { Id, Identifiable } from "@/core/shared/types";
import type { Source } from "@/core/source/Source";
import type { StudySession } from "@/core/study/StudySession";

export interface Repository<T extends Identifiable> {
  all(): Promise<T[]>;
  get(id: Id): Promise<T | undefined>;
  where(predicate: (item: T) => boolean): Promise<T[]>;
  save(item: T): Promise<void>;
  saveMany(items: readonly T[]): Promise<void>;
  remove(id: Id): Promise<void>;
  removeWhere(predicate: (item: T) => boolean): Promise<void>;
}

export type FolderRepository = Repository<Folder>;

export interface SourceRepository extends Repository<Source> {
  inFolder(folderId: Id): Promise<Source[]>;
}

export interface StudySessionRepository extends Repository<StudySession> {
  inFolder(folderId: Id): Promise<StudySession[]>;
}

export interface ChatMessageRepository extends Repository<ChatMessage> {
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
  return `${sourceId}:reading`;
}

/** Small per-browser settings, such as which model the tutor answers with. */
export interface Preferences {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
}

/** The collections the UI can listen to for changes. */
export type Topic = "folders" | "sources" | "sessions" | "messages" | "plans";

/** Lets views re-read when data they show has changed (observer). */
export interface ChangeFeed {
  publish(topic: Topic): void;
  subscribe(topics: readonly Topic[], listener: () => void): () => void;
}
