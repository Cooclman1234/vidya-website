import type { Metadata } from "next";
import { Section } from "@/components/Section";
import { Rule } from "@/components/Rule";
import { CtaBand } from "@/components/CtaBand";
import { WaitlistCta } from "@/components/WaitlistCta";
import { PageHeader, Split } from "@/components/UI";
import { StrataViz, VIZ_HEIGHT } from "@/components/three/Viz";
import { getContent, getLocale } from "@/lib/content";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.groundUp.metaTitle,
    description: pages.groundUp.metaDescription,
    alternates: alternatesFor(await getLocale(), "/ground-up"),
  };
}

export default async function GroundUpPage() {
  const { groundUp, pages, viz, depthLevels } = await getContent();

  return (
    <>
      <Section lead>
        <PageHeader
          eyebrow={groundUp.eyebrow}
          title={groundUp.title}
          lede={groundUp.lede}
          aside={
            <div className="btn-row" style={{ marginTop: "var(--s5)" }}>
              <WaitlistCta />
            </div>
          }
        />
      </Section>

      <Rule />

      <Section label={pages.groundUp.modelSection}>
        <Split>
          <StrataViz
            interactive
            height={VIZ_HEIGHT}
            viz={viz}
            depthLevels={depthLevels}
            title={viz.strata.interactiveTitle}
          />

          <div style={{ display: "grid", gap: "var(--s5)" }}>
            {groundUp.notes.map((note) => (
              <div key={note.title}>
                <p className="h4" style={{ marginBottom: 6 }}>
                  {note.title}
                </p>
                <p className="small">{note.body}</p>
              </div>
            ))}
          </div>
        </Split>

        <div className="btn-row" style={{ marginTop: "var(--s6)" }}>
          <WaitlistCta />
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
