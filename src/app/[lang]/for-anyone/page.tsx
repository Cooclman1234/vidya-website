import type { Metadata } from "next";
import { Section } from "@/components/Section";
import { Rule } from "@/components/Rule";
import { CtaBand } from "@/components/CtaBand";
import { WaitlistCta } from "@/components/WaitlistCta";
import { Eyebrow, NumberedRows, PageHeader } from "@/components/UI";
import { ConvergeViz, VIZ_HEIGHT } from "@/components/three/Viz";
import { getContent, getLocale } from "@/lib/content";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.forAnyone.metaTitle,
    description: pages.forAnyone.metaDescription,
    alternates: alternatesFor(await getLocale(), "/for-anyone"),
  };
}

export default async function ForAnyonePage() {
  const { audiences, pages, viz } = await getContent();
  const p = pages.forAnyone;

  return (
    <>
      <Section lead>
        <PageHeader
          eyebrow={p.eyebrow}
          title={p.title}
          lede={p.lede}
          aside={
            <div className="btn-row" style={{ marginTop: "var(--s5)" }}>
              <WaitlistCta />
            </div>
          }
        />
      </Section>

      <Rule />

      {/* The model and the list it introduces share one section. A <Rule />
          between them was a third bare line in a row — the frame closes on its
          own 2px border, and the list opens on another one directly under the
          eyebrow — so the divider read as a smudge rather than a break. The air
          is still a full section's worth; only the line is gone. */}
      <Section label={p.modelSection}>
        <ConvergeViz height={VIZ_HEIGHT} viz={viz} />

        <div style={{ marginTop: "var(--space-section)" }}>
          <Eyebrow>{p.listEyebrow}</Eyebrow>
        </div>
        {/* The same numbered list the other long pages use, rather than a grid
            written out here — which is what this was, and it carried no phone
            layout, so on a 375px screen the three tracks stayed side by side
            and the prose ran off the edge of the screen one word per line. */}
        <div style={{ marginTop: "var(--s5)" }}>
          <NumberedRows
            headingLevel={2}
            items={audiences.map((a, i) => ({
              n: String(i + 1).padStart(2, "0"),
              title: a.title,
              body: a.body,
              detail: a.detail,
            }))}
          />
        </div>

        <div className="btn-row" style={{ marginTop: "var(--s6)" }}>
          <WaitlistCta />
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
