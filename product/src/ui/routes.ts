import type { Id } from "@/core/shared/types";
import type { StudySession } from "@/core/study/StudySession";

/** Every in-app URL is built here, so a route change is a one-line change. */
export const dashboardPath = () => "/";
export const folderPath = (folderId: Id) => `/folders/${folderId}`;
export const sessionPath = (session: Pick<StudySession, "id" | "folderId">) =>
  `/folders/${session.folderId}/sessions/${session.id}`;
