"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { promoVisible, useAppOffer } from "@/features/app-promo/use-app-offer";
import { StoreButtons } from "@/features/app-promo/app-promo-banner";

const DISMISS_KEY = "pd_app_sticky_closed";

/** Slim bar pinned to the bottom of the home page, with the store buttons. Closing it hides it for this visit. */
export function AppPromoSticky() {
  const pathname = usePathname();
  const { data: offer } = useAppOffer();
  const [closed, setClosed] = useState(true);

  useEffect(() => {
    try {
      setClosed(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setClosed(false);
    }
  }, []);

  if (pathname !== "/" || closed || !offer || !promoVisible(offer, "home")) return null;
  return (
    <div
      role="region"
      aria-label="App offer"
      className="fixed inset-x-0 bottom-[68px] z-30 flex items-center justify-between gap-3 bg-gradient-to-r from-brand-purple-deep to-brand-cocoa-deep px-4 py-2.5 text-brand-cream shadow-[0_-4px_16px_rgba(0,0,0,0.18)] md:bottom-0 md:pr-24"
    >
      <p className="min-w-0 flex-1 text-sm font-semibold leading-tight text-brand-gold-soft">
        {offer.promo.title}
      </p>
      <StoreButtons offer={offer} className="shrink-0 flex-nowrap [&_a]:whitespace-nowrap [&_a]:px-3 [&_a]:py-1.5 [&_a]:text-xs" />
      <button
        type="button"
        aria-label="Close"
        onClick={() => {
          setClosed(true);
          try {
            sessionStorage.setItem(DISMISS_KEY, "1");
          } catch {
            /* ignore */
          }
        }}
        className="shrink-0 rounded-full p-1 text-brand-cream/80"
      >
        <X size={16} />
      </button>
    </div>
  );
}
