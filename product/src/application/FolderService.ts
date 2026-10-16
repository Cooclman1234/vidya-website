import { Folder, type FolderDetails } from "@/core/folder/Folder";
import type { FolderKind } from "@/core/folder/FolderKind";
import type { Registry } from "@/core/shared/Registry";
import { ValidationError, type Id } from "@/core/shared/types";
import type { FolderRepository } from "./ports";
import type { SourceService } from "./SourceService";
import type { StudySessionService } from "./StudySessionService";

/** A folder as the dashboard shows it. */
export interface FolderOverview {
  folder: Folder;
  sourceCount: number;
  sessionCount: number;
}

export class FolderService {
  constructor(
    private readonly folders: FolderRepository,
    private readonly sources: SourceService,
    private readonly sessions: StudySessionService,
    readonly kinds: Registry<FolderKind>,
  ) {}

  get(id: Id): Promise<Folder | undefined> {
    return this.folders.get(id);
  }

  /** Every folder with its counts, most recently changed first. */
  async overview(): Promise<FolderOverview[]> {
    const folders = await this.folders.all();
    folders.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    return Promise.all(
      folders.map(async (folder) => ({
        folder,
        sourceCount: await this.sources.countIn(folder.id),
        sessionCount: folder.supportsSessions ? await this.sessions.countIn(folder.id) : 0,
      })),
    );
  }

  async create(details: FolderDetails & { kindId: string }): Promise<Folder> {
    const kind = this.kinds.get(details.kindId);
    if (kind.beta) {
      throw new ValidationError(`${kind.label}s are still in beta, so they can’t be created yet.`);
    }
    const folder = Folder.create({ ...details, kind });
    await this.folders.save(folder);
    return folder;
  }

  async update(id: Id, details: FolderDetails): Promise<Folder> {
    const folder = await this.folders.get(id);
    if (!folder) throw new ValidationError("That folder no longer exists.");
    const updated = folder.withDetails(details);
    await this.folders.save(updated);
    return updated;
  }

  /** Deletes the folder and everything in it. */
  async remove(id: Id): Promise<void> {
    await this.sessions.removeAllIn(id);
    await this.sources.removeAllIn(id);
    await this.folders.remove(id);
  }
}
