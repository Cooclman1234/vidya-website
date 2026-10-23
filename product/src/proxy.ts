import { refreshSession, type CookieToSet } from "@vidya/auth/server";
import { NextResponse, type NextRequest } from "next/server";
import { appSupabaseConfig } from "@/infrastructure/auth/config";
import { dashboardPath, loginPath } from "@/ui/routes";

/** Pages anyone may open; every other page needs a signed-in learner. */
const PUBLIC_PAGES = ["/login", "/signup", "/auth/"];
/** Signed-in learners are sent on from these to the dashboard. */
const SIGNED_OUT_ONLY = ["/login", "/signup"];

/**
 * Runs before every page and API request: refreshes the learner's session
 * cookies when they are about to expire, sends signed-out visitors to the
 * log-in page (API routes answer 401 instead), and signed-in learners away
 * from it.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const userId = await refreshSession(appSupabaseConfig(), {
    getAll: () => request.cookies.getAll(),
    setAll: (list: CookieToSet[], headers) => {
      // The refreshed cookies go to the page rendering now and back to the browser.
      list.forEach(({ name, value }) => request.cookies.set(name, value));
      response = NextResponse.next({ request });
      list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
    },
  }).catch(() => null);

  const { pathname, search } = request.nextUrl;
  const go = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  if (!userId) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ message: "You were signed out. Log in again." }, { status: 401 });
    }
    if (!PUBLIC_PAGES.some((page) => pathname === page || pathname.startsWith(page))) {
      return go(loginPath(pathname === dashboardPath() ? undefined : pathname + search));
    }
  } else if (SIGNED_OUT_ONLY.includes(pathname)) {
    return go(dashboardPath());
  }
  return response;
}

export const config = {
  // Everything but Next's own files and static files (anything with an extension).
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"],
};
