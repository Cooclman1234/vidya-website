import type { MetadataRoute } from "next";
import { contentFor } from "@/lib/content";
import { defaultLocale } from "@/lib/locale";

/**
 * Nothing here is private, so the whole site is open. The line that earns its
 * keep is the sitemap pointer — see app/sitemap.ts for why the non-English
 * pages depend on it.
 */
export default function robots(): MetadataRoute.Robots {
  const { url } = contentFor(defaultLocale).site;

  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${url}/sitemap.xml`,
  };
}
