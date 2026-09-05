import { getContent } from "@/lib/content";

/**
 * The site's one ask, repeated wherever a section ends.
 *
 * A plain anchor to `#start` — the id the closing <CtaBand /> carries on every
 * page — rather than a scripted scroll. `scroll-behavior: smooth` is already
 * set on <html> in globals.css (and turned off there under
 * `prefers-reduced-motion`), so the jump animates by itself, while the link
 * still works before hydration, with JavaScript off, and when opened in a new
 * tab. Nothing to keep in step and nothing to hydrate.
 *
 * The label comes from the dictionary rather than a prop: it is the same words
 * in the nav and in the hero, and a CTA that says something different halfway
 * down the page reads as a different offer.
 */
export async function WaitlistCta() {
  const { site } = await getContent();

  return (
    <a href="#start" className="btn btn--primary">
      {site.ctaLabel}
    </a>
  );
}
