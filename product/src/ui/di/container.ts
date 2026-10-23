import type { AuthEvents, AuthUser } from "@vidya/auth";
import { createBrowserSupabase, SupabaseAuth } from "@vidya/auth/browser";
import { AccountService } from "@/application/AccountService";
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
import { appSupabaseConfig } from "@/infrastructure/auth/config";
import { SupabaseSession } from "@/infrastructure/auth/SupabaseSession";
import { IndexedDbBlobStore, MemoryBlobStore } from "@/infrastructure/blobs/BlobStores";
import { CachedBlobStore, SupabaseBlobStore } from "@/infrastructure/blobs/SupabaseBlobStore";
import { ChangeBus } from "@/infrastructure/storage/ChangeBus";
import { LocalStorageStore } from "@/infrastructure/storage/KeyValueStore";
import {
  folderShape,
  messageShape,
  planShape,
  sessionShape,
  sourceShape,
  SupabaseChatMessageRepository,
  SupabaseFolderRepository,
  SupabaseLessonPlanRepository,
  SupabaseSourceRepository,
  SupabaseStudySessionRepository,
} from "@/infrastructure/supabase/repositories";
import { RemoteLearningLog } from "@/infrastructure/learning/RemoteLearningLog";
import { RemoteTutor } from "@/infrastructure/tutor/RemoteTutor";
import { SourceTextReader } from "@/infrastructure/tutor/SourceTextReader";

/** Everything the UI is allowed to reach. Views never construct services. */
export interface AppContainer {
  /** The signed-in user. */
  session: Session;
  /** Their name, and signing out. */
  account: AccountService;
  /** Signing in or out elsewhere, e.g. in another tab. */
  authEvents: AuthEvents;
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
 * each interface. Records live in Supabase Postgres and files in Supabase
 * Storage, both as the signed-in learner (row-level security keeps them to
 * their own); to work without the Claude API, swap RemoteTutor for
 * OfflineTutor. Nothing else changes.
 */
export function createAppContainer(user: AuthUser): AppContainer {
  const db = createBrowserSupabase(appSupabaseConfig());
  const auth = new SupabaseAuth(db);
  const feed = new ChangeBus();
  const session = new SupabaseSession(user, feed);

  // Files are kept in Storage; this browser keeps a copy of what it has read, per learner.
  const cache: BlobStore =
    typeof indexedDB === "undefined" ? new MemoryBlobStore() : new IndexedDbBlobStore(`vidya-files-${user.id}`);
  const blobs = new CachedBlobStore(new SupabaseBlobStore(db, user.id), cache);

  const folderRepo = new SupabaseFolderRepository(
    db,
    { table: "folders", shape: folderShape, topic: "folders", cascades: ["sources", "sessions", "messages", "plans"] },
    new FolderCodec(folderKinds),
    feed,
  );
  const sourceRepo = new SupabaseSourceRepository(
    db,
    { table: "sources", shape: sourceShape, topic: "sources", cascades: ["sessions"] },
    new SourceCodec(sourceTypes),
    feed,
  );
  const sessionRepo = new SupabaseStudySessionRepository(
    db,
    {
      table: "sessions",
      select: "*, session_sources(source_id, position)",
      shape: sessionShape,
      topic: "sessions",
      cascades: ["messages", "plans"],
    },
    new StudySessionCodec(sessionKinds),
    feed,
  );
  const messageRepo = new SupabaseChatMessageRepository(
    db,
    { table: "messages", shape: messageShape, topic: "messages" },
    new ChatMessageCodec(),
    feed,
  );
  const planRepo = new SupabaseLessonPlanRepository(
    db,
    { table: "lesson_plans", key: "session_id", shape: planShape, topic: "plans" },
    new LessonPlanCodec(),
    feed,
  );

  // Small per-browser settings (the chosen model) stay in localStorage.
  const store = new LocalStorageStore("vidya");
  const preferences = {
    get: (key: string) => store.read<string>(`pref:${key}`),
    set: (key: string, value: string) => store.write(`pref:${key}`, value),
  };

  const tutor = new RemoteTutor(new SourceTextReader(blobs));
  const learning = new RemoteLearningLog(feed);
  const chat = new ChatService(messageRepo, tutor, chatThreads, preferences, learning);
  const lessons = new LessonService(planRepo, tutor, chat, learning);
  const sources = new SourceService(sourceRepo, blobs);
  const studySessions = new StudySessionService(sessionRepo, folderRepo, sources, chat, sessionKinds);
  const folders = new FolderService(folderRepo, sources, studySessions, folderKinds);
  const account = new AccountService(auth, session);

  return { session, account, authEvents: auth, feed, folders, sources, studySessions, chat, lessons };
}
