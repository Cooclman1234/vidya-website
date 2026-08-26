import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { contentFor } from "@/lib/content";
import { isLocale, locales } from "@/lib/locale";
import { alternatesFor } from "@/lib/seo";
import "../globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-hanken",
  display: "swap",
});

/**
 * One static build per locale. Nothing here is dynamic, so every language is
 * pre-rendered exactly as the single-language site was — adding a locale costs
 * build time, not request time.
 */
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

/* Typed explicitly rather than with the generated `LayoutProps<"/[lang]">`
   helper. That global only exists after a successful typegen, so depending on
   it makes `tsc` fail on a clean checkout until something has built first. */
type LangParams = { params: Promise<{ lang: string }> };

export async function generateMetadata({
  params,
}: LangParams): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = contentFor(lang);

  return {
    metadataBase: new URL(c.site.url),
    title: {
      default: `${c.site.name} — ${c.site.tagline}`,
      template: `%s — ${c.site.name}`,
    },
    description: c.site.summary,
    /* hreflang. Without this the three builds compete with each other in
       search results instead of being understood as one site in three
       languages, and the wrong one gets served to the wrong reader.

       Built for THIS route rather than for the whole layout — see the note in
       lib/seo. Every page below sets its own; none of them may inherit this. */
    alternates: alternatesFor(lang, "/"),
    openGraph: {
      title: `${c.site.name} — ${c.site.tagline}`,
      description: c.site.summary,
      locale: lang,
      type: "website",
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: LangParams & { children: React.ReactNode }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = contentFor(lang);

  return (
    <html lang={lang} className={hanken.variable}>
      <body>
        <a href="#main" className="visually-hidden">
          {c.ui.skipToContent}
        </a>
        <Nav lang={lang} nav={c.nav} ui={c.ui} ctaLabel={c.site.ctaLabel} />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
