import { notFound } from "next/navigation";
import { defaultLocale, isLocale, type Locale } from "@/lib/locale";
import en, { type Content } from "./en";
import de from "./de";

export type { Content };

/**
 * Every locale's copy, keyed by locale.
 *
 * Statically imported rather than lazily `import()`-ed. The dictionaries are a
 * couple of thousand words each and only ever read on the server, so the cost
 * of holding all three is nothing next to the benefit: `Record<Locale, Content>`
 * makes adding a locale to `locales` without adding its file a compile error,
 * which a lazy map of thunks would not catch.
 */
const dictionaries: Record<Locale, Content> = { en, de };

/** The dictionary for a locale you already have in hand. */
export function contentFor(locale: Locale): Content {
  return dictionaries[locale];
}

/**
 * The dictionary for the current request, for Server Components that are not
 * a page and so never receive `params`.
 *
 * `next/root-params` works because `[lang]` sits above the root layout, which
 * makes it a root parameter readable anywhere on the server without threading
 * it through every component. It does NOT work in Client Components — those
 * take their copy as props.
 */
export async function getContent(): Promise<Content> {
  const { lang } = await import("next/root-params");
  const value = await lang();
  if (!value || !isLocale(value)) notFound();
  return dictionaries[value];
}

/** The locale for the current request, on the server. */
export async function getLocale(): Promise<Locale> {
  const { lang } = await import("next/root-params");
  const value = await lang();
  return value && isLocale(value) ? value : defaultLocale;
}
