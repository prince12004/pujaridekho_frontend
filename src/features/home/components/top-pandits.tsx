import Image from "next/image";
import Link from "next/link";
import { CheckCheck, MapPin } from "lucide-react";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { MonogramAvatar } from "@/components/shared/monogram-avatar";
import { SERVER_API_URL } from "@/lib/server-env";

interface PublicPandit {
  _id: string;
  fullName: string;
  photo?: string;
  cities: string[];
  slug?: string;
}

async function fetchFeaturedPandits(): Promise<PublicPandit[]> {
  const res = await fetch(`${SERVER_API_URL}/pandits?limit=100`, { next: { revalidate: 45 } });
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
  const pandits = await fetchFeaturedPandits();
  if (pandits.length === 0) return null;
  return (
    <section id="pandits" className="bg-muted/40 py-20 sm:py-15">
      <Container>
        <SectionHeading
          eyebrow="Meet Our Priests"
          title="Featured Pandits"
          description="Every pandit is identity-verified by our team before being listed."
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
              <div className="flex flex-col gap-4 rounded-2xl border border-l-4 border-border border-l-primary/65 bg-gradient-to-r from-primary/[0.025] via-card to-card p-5 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex items-center gap-4">
                  <div className="relative flex size-20 shrink-0 items-center justify-center">
                    <span aria-hidden className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/20 via-brand-gold/30 to-secondary/15" />
                    <span aria-hidden className="absolute inset-1 rounded-full border border-brand-gold/50" />
                    {pandit.photo ? (
                      <Image
                        src={pandit.photo}
                        alt={pandit.fullName}
                        width={64}
                        height={64}
                        className="relative h-16 w-16 rounded-full border-2 border-card object-cover shadow-sm"
                      />
                    ) : (
                      <MonogramAvatar initials={initialsOf(pandit.fullName)} seed={i} className="relative h-16 w-16 border-2 border-card text-lg shadow-sm" />
                    )}
                    <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-primary text-white">
                      <CheckCheck size={11} />
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading text-base leading-snug">{pandit.fullName}</h3>
                    <span className="text-xs font-semibold text-primary">Featured Pandit</span>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-dashed border-border pt-3">
                  {pandit.cities.length > 0 ? (
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <MapPin size={14} className="mr-1 shrink-0 text-primary" />
                      {pandit.cities.slice(0, 2).map((city) => (
                        <span key={city} className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground">
                          {city}
                        </span>
                      ))}
                      {pandit.cities.length > 2 && (
                        <span className="px-1 py-1 text-xs font-semibold text-primary">&amp; more</span>
                      )}
                    </div>
                  ) : (
                    <span aria-hidden className="flex-1" />
                  )}
                  <Button size="sm" variant="outline" className="main_books shrink-0 font-ui font-bold" asChild>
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
