import Image from "next/image";
import Link from "next/link";
import { CheckCheck, MessageCircle } from "lucide-react";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/shared/star-rating";
import { MonogramAvatar } from "@/components/shared/monogram-avatar";
import { SERVER_API_URL } from "@/lib/server-env";

interface PublicPandit {
  _id: string;
  fullName: string;
  photo?: string;
  specializations: string[];
  experienceYears: number;
  rating: number;
  reviewCount?: number;
  languages: string[];
  completedPoojas: number;
  slug?: string;
}

async function fetchTopPandits(): Promise<PublicPandit[]> {
  const res = await fetch(`${SERVER_API_URL}/pandits?sort=rating&limit=6`, { next: { revalidate: 45 } });
  if (!res.ok) return [];
  const json = await res.json();
  return json.data?.items ?? [];
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export async function TopPandits() {
  const pandits = await fetchTopPandits();
  if (pandits.length === 0) return null;
  // "Top rated" only when real, approved reviews back it up.
  const hasReviews = pandits.some((p) => p.rating > 0 && (p.reviewCount ?? 0) > 0);

  return (
    <section id="pandits" className="bg-muted/40 py-20 sm:py-15">
      <Container>
        <SectionHeading
          eyebrow="Meet Our Priests"
          title={hasReviews ? "Top Rated Pandit Ji" : "Our Verified Pandit Ji"}
          description={
            hasReviews
              ? "Our pandits are identity-verified and rated by the families they've served."
              : "Every pandit is identity-verified by our team before being listed. Ratings will appear here as families review their pujas."
          }
          action={
            <Button variant="outline" size="sm" className="font-ui font-bold sm:h-8 sm:px-2.5 sm:text-sm" asChild>
              <Link href="/pandits">View All Pandits</Link>
            </Button>
          }
          className="mb-12"
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pandits.map((pandit, i) => (
            <Reveal key={pandit._id} delay={(i % 3) * 0.08}>
              <div className="flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    {pandit.photo ? (
                      <Image
                        src={pandit.photo}
                        alt={pandit.fullName}
                        width={64}
                        height={64}
                        className="h-16 w-16 rounded-full object-cover"
                      />
                    ) : (
                      <MonogramAvatar initials={initialsOf(pandit.fullName)} seed={i} className="h-16 w-16 text-lg" />
                    )}
                    <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-primary text-white">
                      <CheckCheck size={11} />
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading text-base leading-snug">{pandit.fullName}</h3>
                    <p className="text-xs font-bold text-primary">
                      {pandit.specializations.length > 0 ? pandit.specializations.join(", ") : "Verified Ritual Specialist"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-y border-dashed border-border py-3">
                  <div>
                    <div className="text-sm font-bold">{pandit.experienceYears} yrs</div>
                    <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      Experience
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-sm font-bold">
                      {pandit.rating > 0 && (pandit.reviewCount ?? 0) > 0 ? (
                        <>
                          {pandit.rating.toFixed(1)} <StarRating rating={pandit.rating} size={13} />
                        </>
                      ) : (
                        <span className="text-muted-foreground">No reviews yet</span>
                      )}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      {(pandit.reviewCount ?? 0) > 0 ? `${pandit.reviewCount} review${pandit.reviewCount === 1 ? "" : "s"}` : "Rating"}
                    </div>
                  </div>
                </div>

                {pandit.languages.length > 0 && (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MessageCircle size={14} className="text-primary" /> {pandit.languages.join(", ")}
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between">
                  <span className="text-sm font-bold text-secondary">
                    {pandit.completedPoojas > 0
                      ? `${pandit.completedPoojas} puja${pandit.completedPoojas === 1 ? "" : "s"} completed`
                      : "New on PujariDekho"}
                  </span>
                  <Button size="sm" variant="outline" className="main_books font-ui font-bold" asChild>
                    <Link href={pandit.slug ? `/pandits/${pandit.slug}` : "/pandits"}>View Profile</Link>
                  </Button>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
