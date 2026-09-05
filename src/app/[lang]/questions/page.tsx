import type { Metadata } from "next";
import { Section } from "@/components/Section";
import { Rule } from "@/components/Rule";
import { CtaBand } from "@/components/CtaBand";
import { WaitlistCta } from "@/components/WaitlistCta";
import { PageHeader } from "@/components/UI";
import { Faq } from "@/components/Faq";
import { getContent, getLocale } from "@/lib/content";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.questions.metaTitle,
    description: pages.questions.metaDescription,
    alternates: alternatesFor(await getLocale(), "/questions"),
  };
}

export default async function QuestionsPage() {
  const { faqs, pages } = await getContent();
  const p = pages.questions;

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

      <Section label={p.listSection}>
        <Faq items={faqs} />

        <div className="btn-row" style={{ marginTop: "var(--s6)" }}>
          <WaitlistCta />
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
