import { NextResponse, type NextRequest } from "next/server";
import {
  LOCALE_COOKIE,
  defaultLocale,
  isLocale,
  locales,
} from "@/lib/locale";

/**
 * Sends a visitor arriving without a locale to the one they can actually read.
 *
 * Note the filename: this convention is `proxy`, not `middleware` — the
 * middleware file is deprecated in this version of Next.
 *
 * Deliberately dependency-free. The docs reach for `negotiator` and
 * `@formatjs/intl-localematcher`, which earn their keep when you are matching
 * regional variants against a long locale list. Three languages with no
 * regional split need about ten lines, and this runs on every request.
 */

/** Parse `Accept-Language` into tags ordered by q-value, best first. */
function preferredLanguages(header: string | null): string[] {
  if (!header) return [];
  return header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params
        .map((p) => p.trim())
        .find((p) => p.startsWith("q="))
        ?.slice(2);
      return { tag: tag.trim().toLowerCase(), q: q ? Number(q) : 1 };
    })
    .filter((entry) => entry.tag && !Number.isNaN(entry.q))
    // Stable within equal q, so the header's own order breaks ties.
    .sort((a, b) => b.q - a.q)
    .map((entry) => entry.tag);
}

function pickLocale(request: NextRequest) {
  /* A language the visitor picked by hand outranks the header their browser
     happens to send — they have already told us the header was wrong. */
  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  if (chosen && isLocale(chosen)) return chosen;

  for (const tag of preferredLanguages(request.headers.get("accept-language"))) {
    if (isLocale(tag)) return tag;
    // "de-AT" and "nl-BE" should land on "de" and "nl".
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasLocale) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  /* Everything except Next's own assets, the metadata files served from the
     app root, and anything with a file extension — without the negative match
     this would try to redirect CSS and images into a locale and break them. */
  matcher: ["/((?!_next|icon\\.svg|.*\\.[\\w]+$).*)"],
};
