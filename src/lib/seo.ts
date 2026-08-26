import type { Metadata } from "next";
import { defaultLocale, localePath, locales, type Locale } from "@/lib/locale";

/**
 * The canonical URL and the hreflang set for ONE route.
 *
 * Every page has to call this with its own path. Declaring `alternates` once in
 * the layout and letting it flow down looks like it works and does not: Next
 * inherits the field into any page that does not set its own, so what an inner
 * page inherits is the LAYOUT's path. Each page under a locale then names the
 * locale home page as its canonical, and a crawler drops all four as duplicates
 * of it — which is what this site was doing on twelve of its fifteen URLs.
 */
export function alternatesFor(lang: Locale, path: string): Metadata["alternates"] {
  return {
    canonical: localePath(lang, path),
    languages: {
      ...Object.fromEntries(locales.map((l) => [l, localePath(l, path)])),
      /* The answer for a reader whose language is none of the three. Without it
         that case is left undefined and the crawler picks for itself. It has to
         name a real URL, not the bare "/" the root redirect starts from. */
      "x-default": localePath(defaultLocale, path),
    },
  };
}
