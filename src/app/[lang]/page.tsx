import Link from "next/link";
import { Section } from "@/components/Section";
import { Rule } from "@/components/Rule";
import { Hero } from "@/components/Hero";
import { CtaBand } from "@/components/CtaBand";
import { WaitlistCta } from "@/components/WaitlistCta";
import { AudienceCards, Compare, Eyebrow, NumberedRows, Split, Stats } from "@/components/UI";
import { GraphViz, VIZ_HEIGHT } from "@/components/three/Viz";
import { getContent, getLocale } from "@/lib/content";
import { localePath } from "@/lib/locale";

/**
 * The first-person "why this exists" section, off.
 *
 * Hidden rather than deleted, at the owner's request — the section, its copy in
 * every dictionary (`origin` in lib/content/*.ts) and the rule above it are all
 * still here. Flip this to `true` to put it back exactly as it was.
 */
const SHOW_ORIGIN = false;

export default async function HomePage() {
  const { audiences, home, origin, pipeline, ui, pages, viz } = await getContent();
  const lang = await getLocale();

  return (
    <>
      <Section lead>
        <Hero />
      </Section>

      <Rule />

      {/* --- the cost, and the loop it puts you in ---------------------------
          One section and one argument, with no rule inside it: the four figures
          are the bill, and the two columns underneath are what you are paying
          it for. Space carries the join. */}
      <Section label={pages.home.statsSection}>
        <Eyebrow>{home.statsEyebrow}</Eyebrow>
        <h2 className="display h2" style={{ margin: "var(--s3) 0 var(--s2)" }}>
          {home.statsTitle}
        </h2>
        <p className="body body--muted">{home.statsNote}</p>

        <div style={{ marginTop: "var(--s6)" }}>
          <Stats items={home.stats} />
        </div>

        <div style={{ marginTop: "var(--s8)" }}>
          <Eyebrow>{home.comparison.eyebrow}</Eyebrow>
          <p
            className="body body--muted"
            style={{ marginTop: "var(--s3)", marginBottom: "var(--s6)" }}
          >
            {home.comparison.lede}
          </p>
          <Compare
            left={home.comparison.left}
            right={home.comparison.right}
            withoutLabel={ui.withoutVidya}
            withLabel={ui.withVidya}
          />
        </div>

        <div className="btn-row" style={{ marginTop: "var(--s6)" }}>
          <WaitlistCta />
        </div>
      </Section>

      <Rule />

      {/* --- the workstation --------------------------------------------------
          What a session looks like, straight after the argument for it. The
          same numbered rows the long pages use, so it carries their phone
          layout. */}
      <Section label={pages.home.workstationSection}>
        <Eyebrow>{home.workstation.eyebrow}</Eyebrow>
        <h2 className="display h2" style={{ margin: "var(--s3) 0 var(--s2)" }}>
          {home.workstation.title}
        </h2>
        <p className="body body--muted" style={{ marginBottom: "var(--s6)" }}>
          {home.workstation.lede}
        </p>
        <NumberedRows items={home.workstation.points} />
      </Section>

      <Rule />

      {/* --- the core idea --------------------------------------------------- */}
      <Section>
        <Eyebrow>{home.strata.eyebrow}</Eyebrow>
        <h2 className="display h2" style={{ margin: "var(--s3) 0 var(--s2)" }}>
          {home.strata.title}
        </h2>
        <p className="body body--muted" style={{ marginBottom: "var(--s6)" }}>
          {home.strata.lede}
        </p>

        <Split>
          <GraphViz height={VIZ_HEIGHT} viz={viz} />
          <div style={{ display: "grid", gap: "var(--s4)" }}>
            {pipeline.map((step) => (
              <div key={step.n}>
                <p className="eyebrow" style={{ color: "var(--ink-70)", marginBottom: 6 }}>
                  {step.n} — {step.tag}
                </p>
                <p className="h4" style={{ marginBottom: 4 }}>
                  {step.title}
                </p>
                <p className="small">{step.blurb}</p>
              </div>
            ))}
            <div className="btn-row">
              <WaitlistCta />
              <Link
                href={localePath(lang, "/how-it-works")}
                className="btn btn--ghost"
              >
                {pages.home.howItWorksInFull}
              </Link>
            </div>
          </div>
        </Split>
      </Section>

      <Rule />

      {/* --- the three ways to study ----------------------------------------- */}
      <Section>
        <Eyebrow>{pages.home.audiencesEyebrow}</Eyebrow>
        <div style={{ marginTop: "var(--s5)" }}>
          <AudienceCards items={audiences} />
        </div>
        <div className="btn-row" style={{ marginTop: "var(--s5)" }}>
          <WaitlistCta />
          <Link href={localePath(lang, "/for-anyone")} className="btn btn--ghost">
            {pages.home.seeAllThree}
          </Link>
        </div>
      </Section>

      {/* --- why it exists ---------------------------------------------------
          The one section written in the first person. It sat last because it
          answers "why should I believe you" — a question the reader only has
          once they have understood what the thing does. Currently hidden; see
          SHOW_ORIGIN at the top of this file. */}
      {SHOW_ORIGIN && (
        <>
          <Rule />

          <Section>
            <Eyebrow>{origin.eyebrow}</Eyebrow>
            <h2 className="display h2" style={{ margin: "var(--s3) 0 var(--s5)" }}>
              {origin.title}
            </h2>
            <div style={{ display: "grid", gap: "var(--s3)" }}>
              {origin.paragraphs.map((para) => (
                <p key={para} className="body">
                  {para}
                </p>
              ))}
            </div>

            <div className="btn-row" style={{ marginTop: "var(--s6)" }}>
              <WaitlistCta />
            </div>
          </Section>
        </>
      )}

      <CtaBand />
    </>
  );
}
