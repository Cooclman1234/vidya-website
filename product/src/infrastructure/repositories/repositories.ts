import type {
  ChatMessageRepository,
  SourceRepository,
  StudySessionRepository,
} from "@/application/ports";
import type { ChatMessage, ChatMessageSnapshot } from "@/core/chat/ChatMessage";
import type { Id } from "@/core/shared/types";
import type { Source } from "@/core/source/Source";
import type { SourceSnapshot } from "@/core/source/sourceTypes";
import type { StudySession, StudySessionSnapshot } from "@/core/study/StudySession";
import { StoredRepository } from "./StoredRepository";

/* The generic repository plus the one query each collection needs. */

export class StoredSourceRepository
  extends StoredRepository<Source, SourceSnapshot>
  implements SourceRepository
{
  async inFolder(folderId: Id): Promise<Source[]> {
    const items = await this.where((s) => s.folderId === folderId);
    return items.sort((a, b) => b.addedAt.getTime() - a.addedAt.getTime());
  }
}

export class StoredStudySessionRepository
  extends StoredRepository<StudySession, StudySessionSnapshot>
  implements StudySessionRepository
{
  async inFolder(folderId: Id): Promise<StudySession[]> {
    const items = await this.where((s) => s.folderId === folderId);
    return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
}

export class StoredChatMessageRepository
  extends StoredRepository<ChatMessage, ChatMessageSnapshot>
  implements ChatMessageRepository
{
  async inThread(sessionId: Id, threadId: string): Promise<ChatMessage[]> {
    const items = await this.where((m) => m.sessionId === sessionId && m.threadId === threadId);
    return items.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }
}
