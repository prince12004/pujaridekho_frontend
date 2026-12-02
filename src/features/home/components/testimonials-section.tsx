import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { HorizontalScroller } from "@/components/shared/horizontal-scroller";
import { ReviewCard } from "@/components/shared/review-card";
import { siteConfig } from "@/lib/constants";
import { SERVER_API_URL } from "@/lib/server-env";

interface PublicTestimonial {
  _id: string;
  name: string;
  location?: string;
  rating: number;
  quote: string;
  photo?: string;
  reviewUrl?: string;
}

async function fetchTestimonials(): Promise<PublicTestimonial[]> {
  const res = await fetch(`${SERVER_API_URL}/testimonials`, { next: { revalidate: 45 } });
  if (!res.ok) return [];
  const json = await res.json();
  return json.data ?? [];
}

export async function TestimonialsSection() {
  const testimonials = await fetchTestimonials();
  if (testimonials.length === 0) return null;

  return (
    <section className="py-20 sm:py-15">
      <Container>
        <SectionHeading
          eyebrow="Real Stories"
          title="What Families Say"
          description="Ratings and reviews from families across Delhi NCR."
          className="mb-10"
        />

        <HorizontalScroller>
          {testimonials.map((testimonial, i) => (
            <div key={testimonial._id} className="w-[340px] shrink-0" style={{ scrollSnapAlign: "start" }}>
              <ReviewCard
                name={testimonial.name}
                subtitle={testimonial.location ?? ""}
                rating={testimonial.rating}
                quote={testimonial.quote}
                photo={testimonial.photo}
                reviewUrl={testimonial.reviewUrl}
                seed={i}
                className="h-full"
              />
            </div>
          ))}
        </HorizontalScroller>

        {siteConfig.googleReviewUrl ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Booked a puja with us?{" "}
            <a
              href={siteConfig.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              Share your experience on Google
            </a>
          </p>
        ) : null}
      </Container>
    </section>
  );
}
