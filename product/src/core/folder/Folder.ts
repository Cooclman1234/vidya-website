import {
  createId,
  optionalText,
  requireText,
  type Codec,
  type Id,
  type Identifiable,
} from "../shared/types";
import type { Registry } from "../shared/Registry";
import type { FolderKind } from "./FolderKind";

export const FOLDER_NAME_MAX = 80;
export const FOLDER_DESCRIPTION_MAX = 400;

export interface FolderDetails {
  name: string;
  description?: string;
}

/**
 * A folder is the top-level container on the dashboard: a course or a project.
 * Immutable — every change returns a new Folder, which keeps React state honest.
 */
export class Folder implements Identifiable {
  private constructor(
    readonly id: Id,
    readonly name: string,
    readonly description: string,
    readonly kind: FolderKind,
    readonly createdAt: Date,
    readonly updatedAt: Date,
  ) {}

  static create(details: FolderDetails & { kind: FolderKind }): Folder {
    const now = new Date();
    return new Folder(
      createId("fld"),
      requireText(details.name, "Name", FOLDER_NAME_MAX),
      optionalText(details.description, "Description", FOLDER_DESCRIPTION_MAX),
      details.kind,
      now,
      now,
    );
  }

  /** Rebuilds a folder from storage. Skips validation — the data was valid when saved. */
  static restore(props: {
    id: Id;
    name: string;
    description: string;
    kind: FolderKind;
    createdAt: Date;
    updatedAt: Date;
  }): Folder {
    return new Folder(
      props.id,
      props.name,
      props.description,
      props.kind,
      props.createdAt,
      props.updatedAt,
    );
  }

  withDetails(details: FolderDetails): Folder {
    return new Folder(
      this.id,
      requireText(details.name, "Name", FOLDER_NAME_MAX),
      optionalText(details.description, "Description", FOLDER_DESCRIPTION_MAX),
      this.kind,
      this.createdAt,
      new Date(),
    );
  }

  get supportsSessions(): boolean {
    return this.kind.capabilities.sessions;
  }
}

export interface FolderSnapshot {
  id: Id;
  name: string;
  description: string;
  kind: string;
  createdAt: string;
  updatedAt: string;
}

export class FolderCodec implements Codec<Folder, FolderSnapshot> {
  constructor(private readonly kinds: Registry<FolderKind>) {}

  encode(folder: Folder): FolderSnapshot {
    return {
      id: folder.id,
      name: folder.name,
      description: folder.description,
      kind: folder.kind.id,
      createdAt: folder.createdAt.toISOString(),
      updatedAt: folder.updatedAt.toISOString(),
    };
  }

  decode(s: FolderSnapshot): Folder {
    return Folder.restore({
      id: s.id,
      name: s.name,
      description: s.description,
      kind: this.kinds.get(s.kind),
      createdAt: new Date(s.createdAt),
      updatedAt: new Date(s.updatedAt),
    });
  }
}
