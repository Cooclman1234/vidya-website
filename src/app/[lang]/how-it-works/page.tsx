import type { Metadata } from "next";
import { Section } from "@/components/Section";
import { Rule } from "@/components/Rule";
import { CtaBand } from "@/components/CtaBand";
import { WaitlistCta } from "@/components/WaitlistCta";
import { Eyebrow, NumberedRows, PageHeader } from "@/components/UI";
import { LatticeViz, VIZ_HEIGHT } from "@/components/three/Viz";
import { getContent, getLocale } from "@/lib/content";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.howItWorks.eyebrow,
    description: pages.howItWorks.metaDescription,
    alternates: alternatesFor(await getLocale(), "/how-it-works"),
  };
}

export default async function HowItWorksPage() {
  const { principles, pages, viz, pipeline, materialOptional } =
    await getContent();
  const p = pages.howItWorks;

  return (
    <>
      <Section lead>
        <PageHeader
          eyebrow={p.eyebrow}
          title={p.titleLines.map((line, i) => (
            <span key={line} style={{ display: "block" }}>
              {line}
            </span>
          ))}
          lede={p.lede}
          aside={
            <div className="btn-row" style={{ marginTop: "var(--s5)" }}>
              <WaitlistCta />
            </div>
          }
        />
      </Section>

      <Rule />

      <Section label={p.stagesSection}>
        <LatticeViz
          height={VIZ_HEIGHT}
          viz={viz}
          pipeline={pipeline}
          materialOptional={materialOptional}
        />

        <div className="btn-row" style={{ marginTop: "var(--s6)" }}>
          <WaitlistCta />
        </div>
      </Section>

      <Rule />

      <Section>
        <Eyebrow>{p.principlesEyebrow}</Eyebrow>
        <div style={{ marginTop: "var(--s5)" }}>
          <NumberedRows items={principles} />
        </div>

        <div className="btn-row" style={{ marginTop: "var(--s6)" }}>
          <WaitlistCta />
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
