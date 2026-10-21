import { ChatService } from "@/application/ChatService";
import { FolderService } from "@/application/FolderService";
import { LessonService } from "@/application/LessonService";
import type { BlobStore, ChangeFeed } from "@/application/ports";
import { SourceService } from "@/application/SourceService";
import { StudySessionService } from "@/application/StudySessionService";
import { ChatMessageCodec } from "@/core/chat/ChatMessage";
import { chatThreads } from "@/core/chat/ChatThread";
import { FolderCodec } from "@/core/folder/Folder";
import { folderKinds } from "@/core/folder/FolderKind";
import { LessonPlanCodec } from "@/core/lesson/LessonPlan";
import type { Session } from "@/core/session/Session";
import { SourceCodec, sourceTypes } from "@/core/source/sourceTypes";
import { sessionKinds } from "@/core/study/SessionKind";
import { StudySessionCodec } from "@/core/study/StudySession";
import { IndexedDbBlobStore, MemoryBlobStore } from "@/infrastructure/blobs/BlobStores";
import { DemoSession } from "@/infrastructure/DemoSession";
import {
  StoredChatMessageRepository,
  StoredSourceRepository,
  StoredStudySessionRepository,
} from "@/infrastructure/repositories/repositories";
import { StoredRepository } from "@/infrastructure/repositories/StoredRepository";
import { ChangeBus } from "@/infrastructure/storage/ChangeBus";
import { LocalStorageStore } from "@/infrastructure/storage/KeyValueStore";
import { RemoteTutor } from "@/infrastructure/tutor/RemoteTutor";
import { SourceTextReader } from "@/infrastructure/tutor/SourceTextReader";

/** Everything the UI is allowed to reach. Views never construct services. */
export interface AppContainer {
  /** The signed-in user. */
  session: Session;
  feed: ChangeFeed;
  folders: FolderService;
  sources: SourceService;
  /** Lesson and tutorial sessions inside folders. */
  studySessions: StudySessionService;
  chat: ChatService;
  /** "Teach me the lesson": the lesson's plan, and teaching it step by step. */
  lessons: LessonService;
}

/**
 * The composition root: the one place that knows which implementation backs
 * each interface. To move to a server, replace the store/repositories here;
 * to work without the Claude API, swap RemoteTutor for OfflineTutor; to add
 * auth, replace DemoSession. Nothing else changes.
 */
export function createAppContainer(): AppContainer {
  const store = new LocalStorageStore("vidya");
  const feed = new ChangeBus();
  const blobs: BlobStore =
    typeof indexedDB === "undefined" ? new MemoryBlobStore() : new IndexedDbBlobStore();

  const folderRepo = new StoredRepository("folders", store, new FolderCodec(folderKinds), feed);
  const sourceRepo = new StoredSourceRepository("sources", store, new SourceCodec(sourceTypes), feed);
  const sessionRepo = new StoredStudySessionRepository(
    "sessions",
    store,
    new StudySessionCodec(sessionKinds),
    feed,
  );
  // v2: messages belong to a session and a thread (v1 belonged to a lesson).
  const messageRepo = new StoredChatMessageRepository("messages", store, new ChatMessageCodec(), feed, 2);
  const planRepo = new StoredRepository("plans", store, new LessonPlanCodec(), feed);

  const tutor = new RemoteTutor(new SourceTextReader(blobs));
  const preferences = {
    get: (key: string) => store.read<string>(`pref:${key}`),
    set: (key: string, value: string) => store.write(`pref:${key}`, value),
  };
  const chat = new ChatService(messageRepo, tutor, chatThreads, preferences);
  const lessons = new LessonService(planRepo, tutor, chat);
  const sources = new SourceService(sourceRepo, sessionRepo, blobs);
  const studySessions = new StudySessionService(sessionRepo, folderRepo, sources, chat, lessons, sessionKinds);
  const folders = new FolderService(folderRepo, sources, studySessions, folderKinds);

  return { session: new DemoSession(), feed, folders, sources, studySessions, chat, lessons };
}
