import { redirect } from "next/navigation";
import { serverAuth } from "@/infrastructure/auth/server";
import { AppProvider } from "@/ui/di/AppProvider";
import { loginPath } from "@/ui/routes";

/**
 * Every page of the workspace: only for a signed-in learner. The proxy sends
 * everyone else to the log-in page already; this checks again, and hands the
 * learner (checked on the server, with their profile) to the browser.
 */
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await (await serverAuth()).currentUser();
  if (!user) redirect(loginPath());
  return <AppProvider user={user}>{children}</AppProvider>;
}
