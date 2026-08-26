/**
 * Everything about locales that does NOT touch the dictionaries.
 *
 * Kept apart from `lib/content` on purpose. That module pulls in every
 * translation and reads `next/root-params`, so it is server-only; this one is
 * plain data and safe to import from a Client Component. Anything a client
 * needs to know about language — the list, the names, how to build a path —
 * lives here, and the words themselves arrive as props.
 */

/**
 * The locales the site actually serves.
 *
 * Dutch is written and still sits in lib/content/nl.ts, but is not served: the
 * copy has not been reviewed. Nothing about it has been deleted, and nothing
 * else in the codebase names a locale — routes, the sitemap, the hreflang set
 * and the language menu are all generated from this array — so bringing it
 * back is this line plus the dictionaries map in lib/content/index.ts.
 */
export const locales = ["en", "de"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/** Endonyms: a language is always named in its own language, never in yours. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
};

/**
 * Where a deliberate choice is remembered.
 *
 * Only ever written when someone actually clicks a language — never by the
 * automatic redirect. Otherwise the first visit would freeze whatever
 * Accept-Language happened to say into a year-long cookie, and a reader whose
 * browser is set to English but who wants German would have to fight it.
 */
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/**
 * A site-root path, prefixed with the locale.
 *
 * Every internal link has to go through this. A bare href would drop the
 * visitor back into English mid-journey, and because that only shows up when
 * you click it in a non-default language it is exactly the kind of bug that
 * survives to production.
 */
export function localePath(locale: Locale, href: string): string {
  if (href === "/") return `/${locale}`;
  // In-page anchors and absolute URLs are left alone.
  if (href.startsWith("#") || /^[a-z]+:/i.test(href)) return href;
  return `/${locale}${href}`;
}

/**
 * Swap the locale on the path the visitor is currently reading, so the
 * language switcher keeps their place instead of sending them home.
 */
export function switchLocalePath(pathname: string, next: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && isLocale(segments[0])) {
    segments[0] = next;
    return `/${segments.join("/")}`;
  }
  return `/${next}${pathname === "/" ? "" : pathname}`;
}

/**
 * Every page the site has, as a locale-less path.
 *
 * The sitemap and the hreflang set on each page are both generated from this
 * one list, so a page added here is discoverable and correctly cross-linked in
 * all three languages at once — rather than whenever someone remembers to
 * update the other two files.
 */
export const routes = [
  "/",
  "/how-it-works",
  "/ground-up",
  "/for-anyone",
  "/questions",
] as const;
