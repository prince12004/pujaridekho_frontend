"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { promoVisible, useAppOffer } from "@/features/app-promo/use-app-offer";
import { StoreButtons } from "@/features/app-promo/app-promo-banner";

const SEEN_KEY = "pd_app_promo_seen";
const QUIET_DAYS = 7;

/** A small bottom sheet on phones, once a week, on the home and puja pages only. */
export function AppPromoPopup() {
  const pathname = usePathname();
  const { data: offer } = useAppOffer();
  const [open, setOpen] = useState(false);
  const onPage = pathname === "/" || pathname === "/poojas";

  useEffect(() => {
    if (!onPage || !offer || !promoVisible(offer, "popup") || window.innerWidth >= 768) return;
    try {
      if (Date.now() - Number(localStorage.getItem(SEEN_KEY) ?? 0) < QUIET_DAYS * 86_400_000) return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => setOpen(true), 8000);
    return () => window.clearTimeout(timer);
  }, [onPage, offer]);

  if (!open || !offer) return null;
  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(SEEN_KEY, String(Date.now()));
    } catch {
      /* private mode: it will simply show again later */
    }
  };
  return (
    <div role="dialog" aria-label="App offer" className="fixed inset-x-3 bottom-20 z-[90] rounded-2xl bg-gradient-to-r from-brand-purple-deep to-brand-cocoa-deep p-4 text-brand-cream shadow-2xl md:hidden">
      <button type="button" onClick={close} aria-label="Close" className="absolute right-2 top-2 rounded-full p-1.5 text-brand-cream/80">
        <X size={16} />
      </button>
      <p className="pr-6 font-heading text-base font-bold text-brand-gold-soft">{offer.promo.title}</p>
      <p className="mt-1 text-sm text-brand-cream/80">{offer.promo.description}</p>
      <StoreButtons offer={offer} className="mt-3" />
    </div>
  );
}
