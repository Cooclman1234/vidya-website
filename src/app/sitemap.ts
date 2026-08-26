import type { MetadataRoute } from "next";
import { contentFor } from "@/lib/content";
import { defaultLocale, localePath, locales, routes } from "@/lib/locale";

/**
 * All fifteen URLs — five routes in three languages — each carrying the same
 * hreflang set the page itself declares.
 *
 * This is the only way a crawler finds the German and Dutch pages at all. The
 * language switcher is a disclosure, so its links are not in the served HTML,
 * and nothing else on the site links across locales; without a sitemap the
 * eight non-English inner pages have no inbound link anywhere.
 *
 * No `lastModified`. Every value available at build time would be the build's
 * own timestamp, which would claim on every deploy that all fifteen pages had
 * just changed — a signal worth less than no signal.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const { url } = contentFor(defaultLocale).site;
  const absolute = (lang: (typeof locales)[number], path: string) =>
    `${url}${localePath(lang, path)}`;

  return locales.flatMap((lang) =>
    routes.map((path) => ({
      url: absolute(lang, path),
      alternates: {
        languages: {
          ...Object.fromEntries(locales.map((l) => [l, absolute(l, path)])),
          "x-default": absolute(defaultLocale, path),
        },
      },
    })),
  );
}
