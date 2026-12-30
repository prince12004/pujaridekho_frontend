import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MediaCard, MediaCardBody, MediaCardFooter, MediaCardImage } from "@/components/shared/media-card";
import { images } from "@/lib/images";
import type { Pooja } from "@/features/home/types";
import type { ImageKey } from "@/lib/images";
import { bookingFeeOf } from "@/lib/booking-fees";
import { CityPrice } from "@/components/shared/city-price";
import type { PriceablePackage } from "@/lib/pooja-pricing";

function resolveImage(src: string) {
  return (src in images ? images[src as ImageKey] : src) || images.bowlWoodenTable;
}

export function PoojaCard({
  pooja,
  hrefBase = "/poojas",
  comingSoon = false,
}: {
  pooja:
    | Pooja
    | {
        slug: string;
        name: string;
        duration?: string;
        location?: string;
        price: number;
        marketPrice?: number;
        image: string;
        tag?: string;
        /** More than one package: the price shown is the lowest one. */
        startsFrom?: boolean;
        /** Lets the price follow the visitor's city. */
        packages?: PriceablePackage[];
        /** Own booking fee; empty = standard, 0 = none. */
        bookingFee?: number | null;
      };
  hrefBase?: string;
  comingSoon?: boolean;
}) {
  const cardFee = bookingFeeOf("bookingFee" in pooja ? pooja : null);
  return (
    <MediaCard>
      <MediaCardImage
        src={resolveImage(pooja.image)}
        alt={pooja.name}
        height="h-60"
        overlay
        badge={
          comingSoon ? (
            <Badge className="bg-secondary/90 font-ui text-[11px] font-bold uppercase tracking-wide text-white">
              Coming Soon
            </Badge>
          ) : pooja.tag ? (
            <Badge className="bg-brand-purple-deep/70 font-ui text-[11px] font-bold text-brand-gold-soft">
              {pooja.tag}
            </Badge>
          ) : undefined
        }
      />
      <MediaCardBody>
        <h3 className="font-heading text-lg leading-snug">{pooja.name}</h3>
        {(pooja.duration || pooja.location) && (
          <div className="flex flex-wrap gap-3 text-xs font-semibold text-muted-foreground">
            {pooja.duration && (
              <span className="flex items-center gap-1">
                <Clock size={13} className="text-primary" /> {pooja.duration}
              </span>
            )}
            {pooja.location && (
              <span className="flex items-center gap-1">
                <MapPin size={13} className="text-primary" /> {pooja.location}
              </span>
            )}
          </div>
        )}
        <MediaCardFooter className="lg:flex-col lg:items-stretch lg:gap-3">
          <div>
            <div className="flex items-baseline gap-1.5">
              {"startsFrom" in pooja && pooja.startsFrom ? (
                <span className="text-[11px] font-semibold text-muted-foreground">From</span>
              ) : null}
              <span className="font-heading text-lg text-secondary">₹<CityPrice startingPrice={pooja.price} packages={"packages" in pooja ? pooja.packages : undefined} /></span>
              {cardFee > 0 ? <span className="text-[11px] font-semibold text-muted-foreground">+ ₹{cardFee} booking fee</span> : null}
            </div>
            <div className="text-[11px] font-semibold text-muted-foreground">
              {"startsFrom" in pooja && pooja.startsFrom ? "Starting total" : "Total"} ₹<CityPrice startingPrice={pooja.price} packages={"packages" in pooja ? pooja.packages : undefined} extra={cardFee} /> · Samagri optional
            </div>
          </div>
          {comingSoon ? (
            <Button size="sm" className="font-ui font-bold lg:w-full" variant="outline" disabled>
              Coming Soon
            </Button>
          ) : (
            <Button size="sm" className="main_books font-ui font-bold lg:w-full" asChild>
              <Link href={`${hrefBase}/${pooja.slug}`}>Book Now</Link>
            </Button>
          )}
        </MediaCardFooter>
      </MediaCardBody>
    </MediaCard>
  );
}
