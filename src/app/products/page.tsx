import type { Metadata } from "next";
import { PageBanner } from "@/components/shared/page-banner";
import { Container } from "@/components/shared/container";
import { CtaBanner } from "@/components/shared/cta-banner";
import { JsonLd, breadcrumbSchema } from "@/components/shared/json-ld";
import { ProductsListingClient } from "@/features/products/components/products-listing-client";
import type { PublicProductListResult } from "@/features/products/api/use-products";
import { fetchPublic } from "@/lib/server-fetch";
import { buildMetadata } from "@/lib/seo";
import { images } from "@/lib/images";
import { env } from "@/lib/env";
import { SERVER_API_URL } from "@/lib/server-env";

const BASE_META = {
  title: "Puja Essentials & Samagri — Shop Online",
  description: "Puja samagri kits, havan samagri, incense, sindoor and more — quality-checked and delivered across Delhi NCR.",
  path: "/products",
};

/** A category filter page is indexable only while that category has products. */
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ category?: string }> }): Promise<Metadata> {
  const { category } = await searchParams;
  const base = buildMetadata(BASE_META);
  if (!category) return base;
  let hasProducts = false;
  try {
    const res = await fetch(`${SERVER_API_URL}/products/categories`, { next: { revalidate: 300 } });
    const cats = ((await res.json()).data ?? []) as { slug: string }[]; // only non-empty categories are returned
    hasProducts = cats.some((c) => c.slug === category);
  } catch {
    hasProducts = true; // never noindex on an API hiccup
  }
  return hasProducts
    ? { ...base, alternates: { canonical: `/products?category=${encodeURIComponent(category)}` } }
    : { ...base, robots: { index: false, follow: true } };
}

export default async function ProductsListingPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const initial = await fetchPublic<PublicProductListResult>(`/products?limit=100${category ? `&category=${encodeURIComponent(category)}` : ""}`);
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Products", path: "/products" }], env.NEXT_PUBLIC_SITE_URL)} />
      <PageBanner
        eyebrow="Puja Essentials"
        title="Everything Your Puja Needs"
        description="Puja samagri kits, havan samagri, incense and other puja essentials — delivered to your door."
        breadcrumbItems={[{ label: "Products" }]}
        image={images.brassBells}
      />

      <section className="py-16 sm:py-20">
        <Container>
          <ProductsListingClient initialData={initial} initialCategory={category ?? null} />
        </Container>
      </section>

      <CtaBanner
        eyebrow="Need Help Choosing?"
        title="Talk to Our Team"
        description="Not sure which samagri kit fits your puja? We'll help you pick the right one."
        primaryAction={{ label: "Contact Us", href: "/contact" }}
        secondaryAction={{ label: "Browse Pujas", href: "/poojas" }}
      />
    </>
  );
}
