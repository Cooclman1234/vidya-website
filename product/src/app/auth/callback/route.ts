import { confirmFromLink } from "@vidya/auth/server";
import { NextResponse } from "next/server";
import { learnerSupabase } from "@/infrastructure/auth/server";
import { loginPath, safeNext } from "@/ui/routes";

/**
 * GET /auth/callback — where the link in a confirmation email leads. It signs
 * the learner in, and they go on to `next`; a link that no longer works goes
 * to the log-in page, which says so.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const confirmed = await confirmFromLink(await learnerSupabase(), url);
  const to = confirmed ? safeNext(url.searchParams.get("next")) : `${loginPath()}?error=confirm`;
  return NextResponse.redirect(new URL(to, url));
}
