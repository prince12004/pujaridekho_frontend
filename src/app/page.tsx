import { HomepageBannerStrip } from "@/features/home/components/homepage-banner-strip";
import { HeroSection } from "@/features/home/components/hero-section";
import { AppPromoBanner } from "@/features/app-promo/app-promo-banner";
import { TrustNumbers } from "@/features/home/components/trust-numbers";
import { FeaturedPoojas } from "@/features/home/components/featured-poojas";
// import { FestivalPoojasSection } from "@/features/home/components/festival-poojas";
import { ShopCategories } from "@/features/home/components/shop-categories";
import { CitiesSection } from "@/features/home/components/cities-section";
import { TopPandits } from "@/features/home/components/top-pandits";
import { HowItWorks } from "@/features/home/components/how-it-works";
import { WhyChooseUs } from "@/features/home/components/why-choose-us";
import { KundliCta } from "@/features/home/components/kundli-cta";
import { PanchangSection } from "@/features/home/components/panchang-section";
import { ReligiousProducts } from "@/features/home/components/religious-products";
import { TestimonialsSection } from "@/features/home/components/testimonials-section";
import { BlogSection } from "@/features/home/components/blog-section";
import { FaqSection } from "@/features/home/components/faq-section";
import { fetchSiteStats } from "@/features/home/site-stats";
import { fetchPublic } from "@/lib/server-fetch";
import { JsonLd } from "@/components/shared/json-ld";
import { HOME_DESCRIPTION, HOME_TITLE, siteConfig } from "@/lib/constants";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { env } from "@/lib/env";

// Canonical, Open Graph and Twitter tags for the homepage (title/description come
// from the root layout so an admin SEO override still applies).
export function generateMetadata(): Metadata {
  const { alternates, openGraph, twitter } = buildMetadata({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/" });
  return { alternates, openGraph, twitter };
}

export default async function Home() {
  const [stats, poojaList, cityList] = await Promise.all([
    fetchSiteStats(),
    fetchPublic<{ items: { name: string; slug: string }[] }>("/poojas?limit=100"),
    fetchPublic<{ name: string }[]>("/cities"),
  ]);
  const heroPoojas = poojaList?.items.map((p) => ({ label: p.name, value: p.slug }));
  const heroCities = cityList?.map((c) => c.name);
  const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  // Official NAP — must match Google Business Profile and other listings exactly.
  const localBusiness = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${siteUrl}/#business`,
    name: "PujariDekho",
    description: "Book verified pandit ji for home, office and festival pujas in Noida, Greater Noida, Ghaziabad, Delhi and Gurugram.",
    url: siteUrl,
    logo: `${siteUrl}/brand/logo.png`,
    image: `${siteUrl}/brand/logo.png`,
    telephone: "+91-9211241314",
    email: siteConfig.contact.email,
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      streetAddress: "7th Floor, Gaur City Center",
      addressLocality: "Greater Noida",
      addressRegion: "Uttar Pradesh",
      postalCode: "201318",
      addressCountry: "IN",
    },
    areaServed: siteConfig.contact.serviceAreas.map((name) => ({ "@type": "City", name })),
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "07:00",
      closes: "22:00",
    },
    // Only real, approved reviews — never testimonials or typed-in numbers.
    ...(stats?.rating && stats.rating.source === "reviews" && stats.rating.count > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: stats.rating.value, reviewCount: stats.rating.count } }
      : {}),
  };
  return (
    <>
      <JsonLd data={localBusiness} />
      <HomepageBannerStrip />
      <HeroSection stats={stats} poojas={heroPoojas} cities={heroCities} />
      <AppPromoBanner location="home" />
      <TrustNumbers />
      <FeaturedPoojas />
      {/* <FestivalPoojasSection /> */}
      <ShopCategories />
      <ReligiousProducts />
      <CitiesSection />
      <TopPandits />
      <HowItWorks />
      <WhyChooseUs />
      <KundliCta />
      <PanchangSection />
      <TestimonialsSection />
      <BlogSection />
      <FaqSection />
    </>
  );
}
