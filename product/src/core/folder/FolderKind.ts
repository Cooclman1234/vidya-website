import { Registry } from "../shared/Registry";

/**
 * What kind of learning a folder holds. The kind decides what a folder can do,
 * so the UI asks the kind ("does this support sessions?") rather than checking
 * which kind it is.
 *
 * To add a kind: implement this interface and register it in `folderKinds`.
 */
export interface FolderKind {
  readonly id: string;
  /** Full name, e.g. "University course". */
  readonly label: string;
  /** One line on what the folder is for, shown when choosing and on the folder. */
  readonly summary: string;
  /**
   * Still being built: shown so learners know it is coming, but new folders
   * of this kind can't be created yet. Existing ones still open.
   */
  readonly beta: boolean;
  readonly capabilities: FolderCapabilities;
}

export interface FolderCapabilities {
  /** Lesson and tutorial sessions can be started inside the folder. */
  readonly sessions: boolean;
}

export const UniversityCourse: FolderKind = {
  id: "university-course",
  label: "University course",
  summary:
    "Follows a course you are taking. Add its lectures, tutorials and notes, then start a session for each lesson or tutorial.",
  beta: false,
  capabilities: { sessions: true },
};

export const SelfLearningProject: FolderKind = {
  id: "self-learning",
  label: "Self-learning project",
  summary:
    "Something you are learning on your own terms, outside a course. We are still building this.",
  beta: true,
  capabilities: { sessions: false },
};

export const folderKinds = new Registry<FolderKind>("folder kind", [
  UniversityCourse,
  SelfLearningProject,
]);
