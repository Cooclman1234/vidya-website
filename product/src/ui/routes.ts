import type { Id } from "@/core/shared/types";
import type { StudySession } from "@/core/study/StudySession";

/** Every in-app URL is built here, so a route change is a one-line change. */
export const dashboardPath = () => "/";
export const folderPath = (folderId: Id) => `/folders/${folderId}`;
export const sessionPath = (session: Pick<StudySession, "id" | "folderId">) =>
  `/folders/${session.folderId}/sessions/${session.id}`;

/** The log-in page; `next` is where to go once logged in. */
export const loginPath = (next?: string) => (next ? `/login?next=${encodeURIComponent(next)}` : "/login");
export const signUpPath = () => "/signup";
export const accountPath = () => "/account";
/** Where the link in a confirmation email leads (see app/auth/callback). */
export const authCallbackPath = () => "/auth/callback";

/**
 * The landing site (tryvidya.tech), outside this app. Set NEXT_PUBLIC_SITE_URL
 * to its address (written out in full so Next.js puts it into the browser
 * bundle); in development it falls back to the landing site's dev server.
 */
export const landingUrl = () =>
  process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "") ||
  (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "https://tryvidya.tech");

/** Only paths inside this app, so a `next` parameter can't send anyone elsewhere. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : dashboardPath();
}
