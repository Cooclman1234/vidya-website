import { ValidationError, createId, requireText, type Codec, type Id, type Identifiable } from "../shared/types";
import type { Registry } from "../shared/Registry";
import { RENAMED_MODES, type SessionKind, type SessionMode } from "./SessionKind";

export const SESSION_TITLE_MAX = 120;

/**
 * Where the learner left the session's workstation: the source that was open,
 * the page each source was on and the chat tab. Opening the session again
 * puts them back there.
 */
export interface SessionPlace {
  sourceId: Id | null;
  /** The page each source was left on, 0-based. */
  pages: Record<Id, number>;
  threadId: string | null;
}

/**
 * One study session inside a course folder: a lesson or a tutorial, based on
 * a chosen subset of the folder's sources and run in one of its kind's modes.
 *
 * (Not to be confused with core/session/Session, which is the signed-in user.)
 */
export class StudySession implements Identifiable {
  private constructor(
    readonly id: Id,
    readonly folderId: Id,
    readonly title: string,
    readonly kind: SessionKind,
    readonly mode: SessionMode,
    readonly sourceIds: readonly Id[],
    readonly createdAt: Date,
    /** Null until the session has been opened. */
    readonly place: SessionPlace | null,
  ) {}

  static create(input: {
    folderId: Id;
    title: string;
    kind: SessionKind;
    mode: SessionMode;
    sourceIds: readonly Id[];
  }): StudySession {
    const sourceIds = [...new Set(input.sourceIds)];
    if (sourceIds.length === 0) {
      throw new ValidationError("Choose at least one source for the session.");
    }
    if (!input.kind.modes.has(input.mode.id)) {
      throw new ValidationError(`A ${input.kind.label.toLowerCase()} can’t be run as “${input.mode.label}”.`);
    }
    return new StudySession(
      createId("ses"),
      input.folderId,
      requireText(input.title, "Title", SESSION_TITLE_MAX),
      input.kind,
      input.mode,
      sourceIds,
      new Date(),
      null,
    );
  }

  static restore(p: {
    id: Id;
    folderId: Id;
    title: string;
    kind: SessionKind;
    mode: SessionMode;
    sourceIds: readonly Id[];
    createdAt: Date;
    place?: SessionPlace | null;
  }): StudySession {
    return new StudySession(p.id, p.folderId, p.title, p.kind, p.mode, p.sourceIds, p.createdAt, p.place ?? null);
  }

  /** "Lesson · Recap", or just "Tutorial" when the kind has one mode. */
  get label(): string {
    return this.kind.modes.all().length > 1 ? `${this.kind.label} · ${this.mode.shortLabel}` : this.kind.label;
  }
}

export interface StudySessionSnapshot {
  id: Id;
  folderId: Id;
  title: string;
  kind: string;
  mode: string;
  sourceIds: Id[];
  createdAt: string;
  /** Absent on sessions stored before the place was kept. */
  place?: SessionPlace | null;
}

export class StudySessionCodec implements Codec<StudySession, StudySessionSnapshot> {
  constructor(private readonly kinds: Registry<SessionKind>) {}

  encode(s: StudySession): StudySessionSnapshot {
    return {
      id: s.id,
      folderId: s.folderId,
      title: s.title,
      kind: s.kind.id,
      mode: s.mode.id,
      sourceIds: [...s.sourceIds],
      createdAt: s.createdAt.toISOString(),
      place: s.place,
    };
  }

  decode(s: StudySessionSnapshot): StudySession {
    const kind = this.kinds.get(s.kind);
    return StudySession.restore({
      id: s.id,
      folderId: s.folderId,
      title: s.title,
      kind,
      mode: kind.modes.get(RENAMED_MODES[s.mode] ?? s.mode),
      sourceIds: s.sourceIds,
      createdAt: new Date(s.createdAt),
      place: s.place,
    });
  }
}
