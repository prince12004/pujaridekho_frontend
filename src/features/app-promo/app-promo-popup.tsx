"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Smartphone, X } from "lucide-react";
import { promoVisible, useAppOffer } from "@/features/app-promo/use-app-offer";
import { StoreButtons } from "@/features/app-promo/app-promo-banner";

const SEEN_KEY = "pd_app_promo_seen";
const QUIET_HOURS = 24;
const DELAY_MS = 2000;

/**
 * Offer pop-up: appears about 2 seconds after the site opens, or as soon as the visitor
 * scrolls (whichever comes first). Centred card on desktop, bottom sheet on phones.
 * Shown once a day on the home and puja list pages.
 */
export function AppPromoPopup() {
  const pathname = usePathname();
  const { data: offer } = useAppOffer();
  const [open, setOpen] = useState(false);
  const onPage = pathname === "/" || pathname === "/poojas";
  const eligible = onPage && promoVisible(offer, "popup");

  useEffect(() => {
    if (!eligible) return;
    try {
      if (Date.now() - Number(localStorage.getItem(SEEN_KEY) ?? 0) < QUIET_HOURS * 3_600_000) return;
    } catch {
      return;
    }
    const show = () => setOpen(true);
    const timer = window.setTimeout(show, DELAY_MS);
    const onScroll = () => {
      if (window.scrollY > 40) show();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [eligible]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || !offer) return null;
  function close() {
    setOpen(false);
    try {
      localStorage.setItem(SEEN_KEY, String(Date.now()));
    } catch {
      /* private mode: it will simply show again later */
    }
  }
  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/50 p-3 md:items-center" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="App offer"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-gradient-to-br from-brand-purple-deep to-brand-cocoa-deep p-6 text-center text-brand-cream shadow-2xl"
      >
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-white/10 p-1.5 text-brand-cream">
          <X size={16} />
        </button>
        {offer.promo.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={offer.promo.imageUrl} alt="" className="mx-auto mb-3 h-28 w-auto rounded-xl object-cover" />
        ) : (
          <span className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-white/10 text-brand-gold-soft">
            <Smartphone size={26} />
          </span>
        )}
        <p className="font-heading text-2xl font-bold text-brand-gold-soft">{offer.promo.title}</p>
        <p className="mt-2 text-sm text-brand-cream/85">{offer.promo.description}</p>
        {offer.code ? (
          <p className="mx-auto mt-3 w-fit rounded-full border border-dashed border-brand-gold-soft/70 px-4 py-1 text-sm">
            Use code <span className="font-bold tracking-wider text-brand-gold-soft">{offer.code}</span>
          </p>
        ) : null}
        <StoreButtons offer={offer} className="mt-5 justify-center" />
        <button type="button" onClick={close} className="mt-3 text-xs text-brand-cream/60 underline">
          Maybe later
        </button>
      </div>
    </div>
  );
}
