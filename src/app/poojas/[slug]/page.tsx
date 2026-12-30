import { PoojaHeroImage } from "@/features/poojas/components/pooja-hero-image";
import { AppPromoBanner } from "@/features/app-promo/app-promo-banner";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock, MapPin, ShieldCheck, Sparkles, User, PackageX } from "lucide-react";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { Container } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { Timeline } from "@/components/shared/timeline";
import { FaqAccordion } from "@/components/shared/faq-accordion";
import { ReviewsSection } from "@/components/shared/reviews-section";
import { RelatedSection } from "@/components/shared/related-section";
import { MediaCard, MediaCardBody, MediaCardImage } from "@/components/shared/media-card";
import { JsonLd, breadcrumbSchema } from "@/components/shared/json-ld";
import { PoojaGallery } from "@/features/poojas/components/pooja-gallery";
import { CityPrice } from "@/components/shared/city-price";
import { PoojaPackages } from "@/features/poojas/components/pooja-packages";
import { SamagriSelector } from "@/features/poojas/components/samagri-selector";
import { IncludedSamagri } from "@/features/poojas/components/included-samagri";
import { CheckoutCta } from "@/features/poojas/components/checkout-cta";
import { PoojaBookingProvider } from "@/features/poojas/components/pooja-booking-context";
import { blogPosts } from "@/features/blog/data";
import { religiousProducts } from "@/features/home/data";
import { buildMetadata } from "@/lib/seo";
import { images } from "@/lib/images";
import { env } from "@/lib/env";
import { SERVER_API_URL } from "@/lib/server-env";
import { bookingFeeOf } from "@/lib/booking-fees";

// Pages are built on first visit and then served from the cache (ISR,
// refreshed in the background) instead of being rendered on every request.
export function generateStaticParams() {
  return [];
}

async function fetchPooja(slug: string) {
  const response = await fetch(`${SERVER_API_URL}/poojas/${slug}`, {
    next: { revalidate: 45 },
  });

  if (!response.ok) {
    return null;
  }

  const json = await response.json();
  return json.data;
}

function resolveImage(src?: string) {
  if (!src) return images.bowlWoodenTable;
  return src in images ? images[src as keyof typeof images] : src;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pooja = await fetchPooja(slug);
  if (!pooja) return {};

  const title: string = pooja.seo?.title || `${pooja.name} — Book Online`;
  const metadata = buildMetadata({
    title,
    description:
      pooja.seo?.description ||
      pooja.shortDescription ||
      pooja.fullDescription ||
      "Book a verified puja online with fixed pricing and an optional samagri kit.",
    path: `/poojas/${pooja.slug}`,
    image: resolveImage(pooja.heroBanner || pooja.featuredImage),
  });
  // Titles that already carry the brand skip the layout's "| PujariDekho" suffix.
  return /pujaridekho/i.test(title) ? { ...metadata, title: { absolute: title } } : metadata;
}

export default async function PoojaDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pooja = await fetchPooja(slug);
  if (!pooja) notFound();

  // Every package already covers the samagri: show it as included, not as a paid kit.
  const samagriInPrice =
    (pooja.packages ?? []).length > 0 && (pooja.packages as { samagriIncluded?: boolean }[]).every((pkg) => pkg.samagriIncluded);

  const relatedBlogs = blogPosts.filter((b) => (pooja.relatedBlogSlugs ?? []).includes(b.slug));
  const relatedProducts = religiousProducts.filter((p) => (pooja.relatedProductSlugs ?? []).includes(p.slug));
  const pageUrl = `${env.NEXT_PUBLIC_SITE_URL}/poojas/${pooja.slug}`;
  const headingImage = resolveImage(pooja.heroBanner || pooja.featuredImage);
  const galleryItems = (Array.isArray(pooja.gallery) ? pooja.gallery : []).filter(
    (item: string) => resolveImage(item) !== headingImage,
  );

  return (
    <>
      <JsonLd
        data={breadcrumbSchema(
          [{ name: "Pujas", path: "/poojas" }, { name: pooja.name, path: `/poojas/${pooja.slug}` }],
          env.NEXT_PUBLIC_SITE_URL,
        )}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: pooja.name,
          serviceType: pooja.name,
          url: pageUrl,
          provider: { "@type": "Organization", name: "PujariDekho" },
          areaServed: "Delhi NCR",
          offers: { "@type": "Offer", price: pooja.startingPrice, priceCurrency: "INR", url: pageUrl },
        }}
      />
      {Array.isArray(pooja.faq) && pooja.faq.length > 0 ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: pooja.faq.map((f: { question: string; answer: string }) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          }}
        />
      ) : null}

      <Container className="pt-6">
        <Breadcrumb items={[{ label: "Pujas", href: "/poojas" }, { label: pooja.name }]} />
      </Container>

      <AppPromoBanner location="pooja_detail" openPath={`pooja/${pooja.slug}`} />

      <section className="py-8">
        <PoojaBookingProvider>
        <Container className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            <div className="relative hidden h-[420px] overflow-hidden rounded-3xl lg:block">
              <PoojaHeroImage src={headingImage} alt={pooja.name} />
            </div>
            {galleryItems.length > 0 ? <PoojaGallery images={galleryItems} alt={pooja.name} /> : null}

            <div className="mains_details mt-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div>
                <span className="font-ui text-xs font-bold uppercase tracking-wide text-primary">{typeof pooja.category === "string" ? pooja.category : pooja.category?.name}</span>
                <h1 className="font-heading mt-1 text-3xl font-bold sm:text-4xl">{pooja.name}</h1>
                <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1.5"><Clock size={15} className="text-primary" /> {pooja.duration ?? ""}</span>
                  <span className="flex items-center gap-1.5"><MapPin size={15} className="text-primary" /> {pooja.location ?? ""}</span>
                  <span className="flex items-center gap-1.5"><ShieldCheck size={15} className="text-primary" /> 100% Verified Pandits</span>
                </div>
              </div>
              <div className="text-right price_right">
                {/* One fixed price only — no comparison "market price" or "% OFF". */}
                {(pooja.packages ?? []).length > 1 ? (
                  <div className="text-xs font-semibold text-muted-foreground">Starting from</div>
                ) : null}
                <div className="font-heading text-3xl text-secondary">₹<CityPrice startingPrice={Number(pooja.startingPrice)} packages={pooja.packages} /></div>
                <div className="text-xs font-semibold text-muted-foreground">
                  {(pooja.packages ?? []).length > 1 ? "Basic package · " : ""}
                  {bookingFeeOf(pooja) > 0 ? (
                    <>
                      + ₹{bookingFeeOf(pooja)} booking fee = ₹
                      <CityPrice startingPrice={Number(pooja.startingPrice)} packages={pooja.packages} extra={bookingFeeOf(pooja)} /> total
                    </>
                  ) : (
                    "No booking fee — pay only this price"
                  )}
                </div>
                <div className="text-xs font-semibold text-muted-foreground">
                  {samagriInPrice ? "All required puja samagri included" : "Samagri not included — optional kit at checkout"}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-8">
              {(pooja.packages ?? []).length > 0 ? (
                <Reveal>
                  <div id="packages" className="scroll-mt-24">
                    <h2 className="font-heading mb-6 text-2xl">Packages &amp; Pricing</h2>
                    <PoojaPackages packages={pooja.packages ?? []} bookingFee={bookingFeeOf(pooja)} samagriIncluded={samagriInPrice} />
                  </div>
                </Reveal>
              ) : null}

              <Reveal>
                {samagriInPrice ? (
                  <IncludedSamagri items={pooja.samagriTemplate?.includedItems ?? []} />
                ) : (
                  <SamagriSelector
                    basePrice={Number(pooja.startingPrice)}
                    includedItems={pooja.samagriTemplate?.includedItems ?? []}
                    estimatedSamagriMrp={pooja.samagriTemplate?.estimatedSamagriMrp}
                  />
                )}
              </Reveal>

              {(pooja.samagriTemplate?.customerArrangeItems ?? []).length > 0 ? (
                <Reveal>
                  <div className="rounded-2xl border border-dashed border-border bg-card p-4">
                    <p className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
                      <PackageX size={18} className="text-accent" /> Customer Will Arrange
                    </p>
                    <p className="mb-3 text-xs text-muted-foreground">
                      These fresh/perishable items aren&apos;t part of the kit — please keep them ready yourself.
                    </p>
                    <ul className="flex flex-wrap gap-2">
                      {pooja.samagriTemplate.customerArrangeItems.map((item: string) => (
                        <li key={item} className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ) : null}
            </div>

            <div id="book" className="mt-10 scroll-mt-24 lg:hidden">
              <CheckoutCta
                bookingFee={bookingFeeOf(pooja)}
                slug={pooja.slug}
                name={pooja.name}
                serviceType="pooja"
                basePrice={Number(pooja.startingPrice)}
                packages={pooja.packages ?? []}
              />
            </div>

            <div className="mt-10 flex flex-col gap-10">
              {/* Each section renders only when the pooja has that content in the database. */}
              {pooja.fullDescription || pooja.shortDescription ? (
                <Reveal>
                  <h2 className="font-heading mb-3 text-2xl">Overview</h2>
                  <p className="whitespace-pre-line text-muted-foreground">{pooja.fullDescription || pooja.shortDescription}</p>
                </Reveal>
              ) : null}

              {(pooja.benefits ?? []).length > 0 ? (
              <Reveal>
                <h2 className="font-heading mb-4 text-2xl">Benefits</h2>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(pooja.benefits ?? []).map((benefit: string) => (
                    <li key={benefit} className="flex gap-2.5 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                      <Sparkles size={16} className="mt-0.5 shrink-0 text-accent" />
                      {benefit}
                    </li>
                  ))}
                </ul>
              </Reveal>
              ) : null}

              {pooja.importance ? (
                <Reveal>
                  <h2 className="font-heading mb-3 text-2xl">Importance</h2>
                  <p className="whitespace-pre-line text-muted-foreground">{pooja.importance}</p>
                </Reveal>
              ) : null}

              {pooja.whoShouldPerform ? (
              <Reveal>
                <h2 className="font-heading mb-3 flex items-center gap-2 text-2xl">
                  <User size={20} className="text-primary" /> Who Should Perform This Puja
                </h2>
                <p className="whitespace-pre-line text-muted-foreground">{pooja.whoShouldPerform}</p>
              </Reveal>
              ) : null}

              {(pooja.vidhiSteps ?? []).length > 0 ? (
              <Reveal>
                <h2 className="font-heading mb-6 text-2xl">Pooja Vidhi</h2>
                <Timeline
                  items={(pooja.vidhiSteps ?? []).map((step: { title: string; description: string }, i: number) => ({
                    label: `Step ${i + 1}`,
                    title: step.title,
                    description: step.description,
                  }))}
                />
              </Reveal>
              ) : null}

              {Array.isArray(pooja.faq) && pooja.faq.length > 0 ? (
                <Reveal>
                  <h2 className="font-heading mb-5 text-2xl">Frequently Asked Questions</h2>
                  <FaqAccordion items={pooja.faq} />
                </Reveal>
              ) : null}

              <Reveal>
                <ReviewsSection entityType="pooja" entityId={pooja._id} />
              </Reveal>

              {relatedProducts.length > 0 ? (
                <RelatedSection title="Related Products">
                  {relatedProducts.map((product) => (
                    <MediaCard key={product.slug}>
                      <MediaCardImage src={images[product.image]} alt={product.name} height="h-36" />
                      <MediaCardBody>
                        <span className="font-heading text-sm">{product.name}</span>
                        <span className="font-heading text-base text-secondary">₹{product.price.toLocaleString("en-IN")}</span>
                      </MediaCardBody>
                    </MediaCard>
                  ))}
                </RelatedSection>
              ) : null}

              {relatedBlogs.length > 0 ? (
                <RelatedSection title="Related Blogs">
                  {relatedBlogs.map((blog) => (
                    <MediaCard key={blog.slug} href={`/blog/${blog.slug}`}>
                      <MediaCardImage src={images[blog.image]} alt={blog.title} height="h-36" />
                      <MediaCardBody>
                        <span className="text-xs font-semibold text-muted-foreground">{blog.readTime}</span>
                        <span className="font-heading text-sm leading-snug">{blog.title}</span>
                      </MediaCardBody>
                    </MediaCard>
                  ))}
                </RelatedSection>
              ) : null}
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="sticky top-24">
              <CheckoutCta
                bookingFee={bookingFeeOf(pooja)}
                slug={pooja.slug}
                name={pooja.name}
                serviceType="pooja"
                basePrice={Number(pooja.startingPrice)}
                packages={pooja.packages ?? []}
              />
            </div>
          </div>
        </Container>
        </PoojaBookingProvider>
      </section>
    </>
  );
}
