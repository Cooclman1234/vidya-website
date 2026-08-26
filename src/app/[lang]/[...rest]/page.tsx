import { notFound } from "next/navigation";

/**
 * Turns any unmatched path under a locale into a real 404.
 *
 * Without this, a URL that matches no route at all is handled by Next's own
 * built-in error page rather than by our not-found.tsx — because that file now
 * lives inside `[lang]`, and there is no route segment above it left to own the
 * global case. Catching the path here means `notFound()` is thrown from INSIDE
 * the locale segment, so the nearest not-found is ours: translated, and with
 * the nav and footer still around it.
 *
 * More specific routes always win over a catch-all, so this never shadows a
 * real page.
 */
export default function CatchAll(): never {
  notFound();
}
