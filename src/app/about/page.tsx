import type { Metadata } from "next";
import { PageBanner } from "@/components/shared/page-banner";
import { CtaBanner } from "@/components/shared/cta-banner";
import { FaqAccordion } from "@/components/shared/faq-accordion";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { JsonLd, breadcrumbSchema } from "@/components/shared/json-ld";
import { CompanyStory } from "@/features/about/components/company-story";
import { MissionVision } from "@/features/about/components/mission-vision";
import { WhyChooseAbout } from "@/features/about/components/why-choose-about";
import { JourneySection } from "@/features/about/components/journey-section";
import { TeamSection } from "@/features/about/components/team-section";
import { aboutFaq } from "@/features/about/data";
import { buildMetadata } from "@/lib/seo";
import { images } from "@/lib/images";
import { env } from "@/lib/env";


export const metadata: Metadata = buildMetadata({
  title: "About Us – Verified Pandit Booking in Delhi NCR",
  description:
    "PujariDekho helps families in Noida, Greater Noida, Ghaziabad, Delhi and Gurugram book verified pandit ji at fixed prices, with optional samagri. Our story and team.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([{ name: "About Us", path: "/about" }], env.NEXT_PUBLIC_SITE_URL)}
      />
      <PageBanner
        eyebrow="Our Story"
        title="Bringing trusted pandits to every family's doorstep"
        description="PujariDekho connects families with verified, experienced pandits for every puja and sanskar — with fixed prices and no last-minute surprises."
        breadcrumbItems={[{ label: "About Us" }]}
        image={images.heroTemple}
      />

      <CompanyStory />
      <MissionVision />
      <WhyChooseAbout />
      <JourneySection />
      <TeamSection />

      <CtaBanner
        eyebrow="Partner With Us"
        title="Become a Partner"
        description="Samagri suppliers, temples and community organizations — let's serve more families together."
        primaryAction={{ label: "Get in Touch", href: "/contact" }}
        secondaryAction={{ label: "Become a Pandit", href: "/become-a-pandit" }}
      />

      <section className="pb-20 sm:pb-28">
        <Container className="max-w-[820px]">
          <SectionHeading eyebrow="Good to Know" title="Frequently Asked Questions" className="mb-8" />
          <FaqAccordion items={aboutFaq} />
        </Container>
      </section>
    </>
  );
}
