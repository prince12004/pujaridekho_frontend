"use client";

import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { Container } from "@/components/shared/container";
import { cn } from "@/lib/utils";
import { campaignOf, promoVisible, useAppOffer, usePromoDismissed, type AppOffer } from "@/features/app-promo/use-app-offer";

type Device = "android" | "ios" | "other";
function detectDevice(): Device {
  if (typeof navigator === "undefined") return "other";
  if (/android/i.test(navigator.userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return "ios";
  return "other";
}

/** Store buttons (only the links the admin has set), the phone's own store first. */
export function StoreButtons({ offer, className }: { offer: AppOffer; className?: string }) {
  const [device, setDevice] = useState<Device>("other");
  useEffect(() => setDevice(detectDevice()), []);
  const buttons = [
    { key: "android", url: offer.stores.android, text: offer.promo.googlePlayText },
    { key: "ios", url: offer.stores.ios, text: offer.promo.appStoreText },
  ].filter((b) => b.url);
  if (device === "ios") buttons.reverse();
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {buttons.map((b, i) => (
        <a
          key={b.key}
          href={b.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "rounded-full px-4 py-2 text-sm font-bold transition-opacity hover:opacity-90",
            i === 0 ? "bg-white text-brand-purple-deep" : "border border-white/60 text-white",
          )}
        >
          {b.text}
        </a>
      ))}
    </div>
  );
}

/** Opens the app on a phone that has it; otherwise falls back to the store. Needs a link scheme set in Settings. */
export function OpenInAppButton({ offer, path }: { offer: AppOffer; path: string }) {
  const [device, setDevice] = useState<Device>("other");
  useEffect(() => setDevice(detectDevice()), []);
  const scheme = offer.promo.deepLinkScheme;
  const store = device === "ios" ? offer.stores.ios : offer.stores.android;
  if (!scheme || device === "other") return null;

  const open = () => {
    const started = Date.now();
    window.location.href = `${scheme}${path.replace(/^\//, "")}`;
    // If the app opened, the page is hidden; if not, send them to the store.
    window.setTimeout(() => {
      if (document.visibilityState === "visible" && Date.now() - started < 2500 && store) window.location.href = store;
    }, 1500);
  };
  return (
    <button type="button" onClick={open} className="rounded-full border border-white/60 px-4 py-2 text-sm font-bold text-white">
      Open in app
    </button>
  );
}

/** "Get 20% OFF" promotion. `location` must be one the admin has switched on. */
export function AppPromoBanner({ location, openPath, className, wrap = true }: { location: string; openPath?: string; className?: string; wrap?: boolean }) {
  const { data: offer } = useAppOffer();
  const dismissed = usePromoDismissed(campaignOf(offer));
  if (!offer || dismissed || !promoVisible(offer, location)) return null;
  const { promo } = offer;

  const card = (
    <div
      role="region"
      aria-label="App offer"
      className={cn("flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-brand-purple-deep to-brand-cocoa-deep p-5 text-brand-cream shadow-md sm:flex-row sm:items-center sm:justify-between", className)}
    >
      <div className="flex items-center gap-4">
        {promo.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={promo.imageUrl} alt="" loading="lazy" className="size-16 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-brand-gold-soft">
            <Smartphone size={22} />
          </span>
        )}
        <div>
          <p className="font-heading text-lg font-bold text-brand-gold-soft">{promo.title}</p>
          <p className="mt-0.5 text-sm text-brand-cream/80">{promo.description}</p>
          {offer.code ? <p className="mt-1 text-xs text-brand-cream/70">Use code <span className="font-bold tracking-wider">{offer.code}</span> in the app.</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <StoreButtons offer={offer} />
        {openPath ? <OpenInAppButton offer={offer} path={openPath} /> : null}
      </div>
    </div>
  );
  return wrap ? <Container className="my-6">{card}</Container> : card;
}
