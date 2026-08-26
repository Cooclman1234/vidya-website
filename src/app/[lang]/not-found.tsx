import Link from "next/link";
import { Section } from "@/components/Section";
import { Rule } from "@/components/Rule";
import { Eyebrow } from "@/components/UI";
import { contentFor, getLocale } from "@/lib/content";
import { localePath } from "@/lib/locale";

/**
 * Reached both for a real 404 and for an unknown locale segment, so it reads
 * the locale through getLocale(), which falls back to the default rather than
 * throwing — a 404 page that itself cannot render is a worse 404 page.
 */
export default async function NotFound() {
  const lang = await getLocale();
  const { pages, nav } = contentFor(lang);
  const p = pages.notFound;

  return (
    <>
      <Section lead>
        <Eyebrow>{p.eyebrow}</Eyebrow>
        <h1 className="display h2" style={{ margin: "var(--s3) 0 var(--s4)" }}>
          {p.title}
        </h1>
        <p className="body body--muted">{p.body}</p>
        <div className="btn-row" style={{ marginTop: "var(--s5)" }}>
          <Link href={localePath(lang, "/")} className="btn btn--primary">
            {p.home}
          </Link>
          <Link
            href={localePath(lang, nav[0].href)}
            className="btn btn--ghost"
          >
            {nav[0].label}
          </Link>
        </div>
      </Section>
      <Rule />
    </>
  );
}
