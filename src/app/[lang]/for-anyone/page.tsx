import type { Metadata } from "next";
import { Section } from "@/components/Section";
import { Rule } from "@/components/Rule";
import { CtaBand } from "@/components/CtaBand";
import { Eyebrow, PageHeader } from "@/components/UI";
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
        <div style={{ marginTop: "var(--s5)", borderTop: "2px solid var(--rule)" }}>
          {audiences.map((a, i) => (
            <div
              key={a.title}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(64px, 120px) minmax(0, 340px) minmax(0, 1fr)",
                gap: "var(--s4) clamp(24px, 4vw, 72px)",
                alignItems: "start",
                paddingBlock: "var(--space-row)",
                borderBottom: "2px solid var(--rule)",
              }}
            >
              <p style={{ fontWeight: 800, fontSize: 15, lineHeight: "28px" }}>
                {String(i + 1).padStart(2, "0")}
              </p>
              <h2 className="h4" style={{ fontSize: 24, lineHeight: "28px" }}>
                {a.title}
              </h2>
              <div>
                <p className="body" style={{ maxWidth: "52ch" }}>
                  {a.body}
                </p>
                <p className="small" style={{ marginTop: 12, maxWidth: "52ch" }}>
                  {a.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
