import Link from "next/link";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { PoojaCard } from "@/features/home/components/pooja-card";
import { SERVER_API_URL } from "@/lib/server-env";

interface PublicPooja {
  _id: string;
  slug: string;
  name: string;
  featuredImage?: string;
  startingPrice: number;
  packages?: { price: number; cityPrices?: { city: string; price: number }[] }[];
  marketPrice?: number;
  category?: { name: string };
  bookingFee?: number | null;
}

async function fetchFeaturedPoojas(): Promise<PublicPooja[]> {
  const res = await fetch(`${SERVER_API_URL}/poojas?limit=12`, { next: { revalidate: 45 } });
  if (!res.ok) return [];
  const json = await res.json();
  return json.data?.items ?? [];
}

export async function FeaturedPoojas() {
  const poojas = await fetchFeaturedPoojas();
  if (poojas.length === 0) return null;

  return (
    <section id="poojas" className="py-20 sm:py-15">
      <Container>
        <SectionHeading
          eyebrow="Most Booked"
          title="Popular Pujas"
          description="Traditional rituals performed by verified pandits at a fixed price — add the complete samagri kit at checkout if you need it."
          action={
            <Button variant="outline" size="sm" className="font-ui font-bold sm:h-8 sm:px-2.5 sm:text-sm" asChild>
              <Link href="/poojas">View All Pujas</Link>
            </Button>
          }
          className="mb-12"
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {poojas.map((pooja, i) => (
            <Reveal key={pooja._id} delay={(i % 3) * 0.08}>
              <PoojaCard
                pooja={{
                  slug: pooja.slug,
                  name: pooja.name,
                  location: pooja.category?.name,
                  price: pooja.startingPrice,
                  marketPrice: pooja.marketPrice,
                  image: pooja.featuredImage ?? "bowlWoodenTable",
                  startsFrom: (pooja.packages?.length ?? 0) > 1,
                  packages: pooja.packages,
                  bookingFee: pooja.bookingFee,
                }}
              />
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
