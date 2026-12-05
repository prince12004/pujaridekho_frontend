"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2, ShieldCheck } from "lucide-react";
import { SearchBar } from "@/components/shared/search-bar";
import { Reveal } from "@/components/shared/reveal";
import { MediaCard, MediaCardBody, MediaCardFooter } from "@/components/shared/media-card";
import { Button } from "@/components/ui/button";
import { usePandits, type PublicPandit, type PublicPanditListResult } from "@/features/pandits/api/use-pandits";
import { useInfiniteScrollSentinel } from "@/lib/use-infinite-scroll";

/** Whole photo (never cropped, uploaded photos are framed differently); initials when there is no photo. */
function PanditPhoto({ photo, name }: { photo?: string; name: string }) {
    if (!photo) {
        const initials = name
            .replace(/^pandit\s+/i, "")
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? "")
            .join("");
        return (
            <div className="flex h-64 items-center justify-center bg-gradient-to-br from-primary/15 via-brand-gold/15 to-secondary/10">
                <span className="font-heading flex size-24 items-center justify-center rounded-full bg-card text-3xl font-bold text-primary shadow-sm">
                    {initials}
                </span>
            </div>
        );
    }
    return (
        <div className="relative h-64 overflow-hidden bg-muted">
            {/* Whole photo, never cropped; a blurred copy fills the sides. */}
            {/* Resized by the image optimiser: a tiny copy for the blur, a card-sized one for the photo. */}
            <Image src={photo} alt="" aria-hidden fill sizes="48px" quality={40} className="scale-110 object-cover opacity-60 blur-xl" />
            <Image
              src={photo}
              alt={name}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              quality={65}
              className="object-contain transition-transform duration-500 group-hover:scale-[1.03]"
            />
        </div>
    );
}

function ratingSummary(pandit: PublicPandit) {
    const reviewCount = pandit.reviewCount ?? 0;
    if (pandit.rating <= 0) return "Rating: —";
    const source = reviewCount > 0 ? "Rating" : "Admin rating";
    const reviews = reviewCount > 0 ? ` (${reviewCount} review${reviewCount === 1 ? "" : "s"})` : "";
    return `${source}: ${pandit.rating.toFixed(1)} ★${reviews}`;
}

export function PanditsListingClient({ initialData }: { initialData?: PublicPanditListResult }) {
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [accumulated, setAccumulated] = useState<PublicPandit[]>(initialData?.items ?? []);
    const { data, isLoading } = usePandits({ search, page, limit: 12 }, { initialData: !search && page === 1 ? initialData : undefined });

    useEffect(() => {
        setPage(1);
        setAccumulated([]);
    }, [search]);

    useEffect(() => {
        if (!data) return;
        setAccumulated((prev) => (page === 1 ? data.items : [...prev, ...data.items]));
    }, [data, page]);

    const hasMore = data ? page < data.totalPages : false;
    const sentinelRef = useInfiniteScrollSentinel(() => setPage((p) => p + 1), hasMore);

    return (
        <div>
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <SearchBar value={search} onChange={setSearch} placeholder="Search pandits…" className="max-w-xs" />
            </div>

            <h2 className="sr-only">Our verified pandits</h2>

            {isLoading && accumulated.length === 0 ? (
                <p className="py-16 text-center text-muted-foreground">Loading verified pandits…</p>
            ) : accumulated.length ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {accumulated.map((pandit) => (
                        <Reveal key={pandit._id} delay={0}>
                            <MediaCard>
                                <PanditPhoto photo={pandit.photo} name={pandit.fullName} />
                                <MediaCardBody>
                                    <h3 className="font-heading text-lg leading-snug">
                                        <Link href={`/pandits/${pandit.slug}`} className="hover:text-primary">{pandit.fullName}</Link>
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        {pandit.specializations.length > 0 ? pandit.specializations.join(", ") : "Verified ritual specialist"}
                                    </p>
                                    <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                                        {pandit.cities.length > 0 && <div>Serves: {pandit.cities.join(", ")}</div>}
                                        {pandit.languages.length > 0 && <div>Languages: {pandit.languages.join(", ")}</div>}
                                        {pandit.experienceYears ? <div>Experience: {pandit.experienceYears} years</div> : null}
                                        <div>{ratingSummary(pandit)}</div>
                                    </div>
                                    <MediaCardFooter>
                                        <Link href={`/pandits/${pandit.slug}`} className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
                                            <ShieldCheck size={14} /> View profile
                                        </Link>
                                        <Button size="sm" className="main_books font-ui font-bold" asChild>
                                            <Link href="/poojas">Book a Puja</Link>
                                        </Button>
                                    </MediaCardFooter>
                                </MediaCardBody>
                            </MediaCard>
                        </Reveal>
                    ))}
                </div>
            ) : (
                <p className="py-16 text-center text-muted-foreground">No pandits match that search yet.</p>
            )}

            {hasMore && (
                <div ref={sentinelRef} className="flex justify-center py-8">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
            )}
        </div>
    );
}
