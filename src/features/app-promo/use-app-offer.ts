import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { getCustomerAccessToken } from "@/lib/customer-api-client";

export interface AppOffer {
  available: boolean;
  code: string | null;
  discount: { type: "flat" | "percentage" | "full"; value: number; component: string } | null;
  platforms: string[];
  eligible: boolean | null;
  reason: string | null;
  promo: {
    enabled: boolean;
    title: string;
    description: string;
    imageUrl: string;
    googlePlayText: string;
    appStoreText: string;
    locations: string[];
    startDate?: string | null;
    endDate?: string | null;
    deepLinkScheme: string;
    campaignId?: string;
  };
  stores: { android: string; ios: string };
}

/** The app-download offer: what to show, which store links to use, and whether this customer can still claim it. */
export function useAppOffer() {
  return useQuery({
    queryKey: ["app-offer"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const token = getCustomerAccessToken();
      const res = await apiClient.get<{ data: AppOffer }>("/coupons/app-offer", { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      return res.data.data;
    },
  });
}

/** Banner is shown only for the places, dates and store links the admin has set up. */
export function promoVisible(offer: AppOffer | undefined, location: string) {
  if (!offer?.available || !offer.promo?.enabled || !offer.promo.locations.includes(location)) return false;
  const now = Date.now();
  if (offer.promo.startDate && now < new Date(offer.promo.startDate).getTime()) return false;
  if (offer.promo.endDate && now > new Date(offer.promo.endDate).getTime()) return false;
  // Someone who has already used the offer shouldn't be told to go and claim it.
  if (offer.eligible === false) return false;
  return Boolean(offer.stores.android || offer.stores.ios);
}

const SEEN_KEY = "pd_app_promo_seen";
const DISMISS_EVENT = "pd-app-promo-dismissed";

function isDismissed(campaign: string) {
  try {
    if (localStorage.getItem(SEEN_KEY) === campaign) return true;
  } catch {
    /* storage blocked: fall through to the cookie */
  }
  return document.cookie.split("; ").some((c) => c === `${SEEN_KEY}=${encodeURIComponent(campaign)}`);
}

/**
 * Closing the offer hides it everywhere for good (localStorage plus a one-year cookie),
 * until the admin starts a new campaign in Settings.
 */
export function dismissPromo(campaign: string) {
  try {
    localStorage.setItem(SEEN_KEY, campaign);
  } catch {
    /* private mode */
  }
  document.cookie = `${SEEN_KEY}=${encodeURIComponent(campaign)}; max-age=31536000; path=/; SameSite=Lax`;
  window.dispatchEvent(new Event(DISMISS_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(DISMISS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(DISMISS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export const campaignOf = (offer: AppOffer | undefined) => offer?.promo.campaignId || "1";

/** True once this visitor has closed the current campaign (always true during server rendering). */
export function usePromoDismissed(campaign: string) {
  return useSyncExternalStore(subscribe, () => isDismissed(campaign), () => true);
}
