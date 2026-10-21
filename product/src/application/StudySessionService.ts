import type { SessionKind } from "@/core/study/SessionKind";
import { StudySession } from "@/core/study/StudySession";
import type { Registry } from "@/core/shared/Registry";
import { ValidationError, type Id } from "@/core/shared/types";
import type { ChatService } from "./ChatService";
import type { LessonService } from "./LessonService";
import type { FolderRepository, StudySessionRepository } from "./ports";
import type { SourceService } from "./SourceService";

export interface StartSessionInput {
  folderId: Id;
  title: string;
  kindId: string;
  modeId: string;
  sourceIds: readonly Id[];
}

/** Starting, finding and removing lesson and tutorial sessions inside a folder. */
export class StudySessionService {
  constructor(
    private readonly sessions: StudySessionRepository,
    private readonly folders: FolderRepository,
    private readonly sources: SourceService,
    private readonly chat: ChatService,
    private readonly lessons: LessonService,
    readonly kinds: Registry<SessionKind>,
  ) {}

  inFolder(folderId: Id): Promise<StudySession[]> {
    return this.sessions.inFolder(folderId);
  }

  async countIn(folderId: Id): Promise<number> {
    return (await this.sessions.inFolder(folderId)).length;
  }

  get(id: Id): Promise<StudySession | undefined> {
    return this.sessions.get(id);
  }

  /**
   * Checks the folder allows sessions and that every chosen source belongs to
   * it, saves the session, and opens its chats.
   */
  async start(input: StartSessionInput): Promise<StudySession> {
    const folder = await this.folders.get(input.folderId);
    if (!folder) throw new ValidationError("That folder no longer exists.");
    if (!folder.supportsSessions) {
      throw new ValidationError(`${folder.kind.label} folders don’t have sessions yet.`);
    }

    const chosen = await this.sources.many(input.sourceIds);
    if (chosen.some((s) => s.folderId !== folder.id)) {
      throw new ValidationError("A chosen source belongs to another folder.");
    }

    const kind = this.kinds.get(input.kindId);
    const session = StudySession.create({
      folderId: folder.id,
      title: input.title,
      kind,
      mode: kind.modes.get(input.modeId),
      sourceIds: chosen.map((s) => s.id),
    });

    await this.sessions.save(session);
    await this.chat.open(session, chosen);
    return session;
  }

  async remove(id: Id): Promise<void> {
    await this.chat.clear(id);
    await this.lessons.clear(id);
    await this.sessions.remove(id);
  }

  async removeAllIn(folderId: Id): Promise<void> {
    const doomed = await this.sessions.inFolder(folderId);
    await Promise.all(doomed.flatMap((s) => [this.chat.clear(s.id), this.lessons.clear(s.id)]));
    await this.sessions.removeWhere((s) => s.folderId === folderId);
  }
}
