"use client";

import { AppPromoPopup } from "@/features/app-promo/app-promo-popup";
import { NewYearFlyerPopup } from "@/features/new-year-promo/new-year-flyer-popup";
import { usePathname } from "next/navigation";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { StickyMobileCta } from "@/components/layout/sticky-mobile-cta";
import { WhatsappFloatButton } from "@/components/shared/whatsapp-float-button";
import type { FooterGroup, PublicContactSettings, SeoSettings } from "@/features/seo-pages/api";

// The Admin Panel and the customer Account dashboard each render their own
// dedicated shell (sidebar/header) and must never show the public marketing
// chrome. Kept as a client-side pathname check rather than a route-group
// restructure, so the existing public tree is untouched.
export function ConditionalPublicChrome({
  children,
  footerGroups,
  contactSettings,
  footerCopy,
}: {
  children: React.ReactNode;
  footerGroups: FooterGroup[];
  contactSettings: PublicContactSettings | null;
  footerCopy: SeoSettings["footer"];
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const isAccountRoute = pathname?.startsWith("/account");

  if (isAdminRoute || isAccountRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main className="pb-16 md:pb-0">{children}</main>
      <SiteFooter groups={footerGroups} contactSettings={contactSettings} copy={footerCopy} />
      <StickyMobileCta />
      <WhatsappFloatButton />
      <NewYearFlyerPopup />
      <AppPromoPopup />
    </>
  );
}
