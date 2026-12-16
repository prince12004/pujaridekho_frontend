"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

// Google Analytics 4. Production only, and not on the admin / CRM panels so staff
// visits aren't counted. GA4 picks up client-side page changes by itself.
const GA_MEASUREMENT_ID = "G-V3B8SGZNSL";

export function GoogleAnalytics() {
  const pathname = usePathname() ?? "";
  if (process.env.NODE_ENV !== "production") return null;
  if (/^\/(admin|crm)(\/|$)/.test(pathname)) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${GA_MEASUREMENT_ID}');`}
      </Script>
    </>
  );
}
