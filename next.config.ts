import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Security headers for every response. (CSP is limited to frame-ancestors so
  // existing scripts — payments, analytics — keep working.)
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(self)" },
        ],
      },
      {
        // Private pages: never cache, never index.
        source: "/:dir(account|admin|cart|checkout|booking-checkout|orders|payment)/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
  images: {
    // Largest variant 2048px (default 3840) — full-width banners stay sharp without huge downloads.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },

      // Cloudinary media
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },

      // Media Library uploads — Google Cloud Storage in production, local API disk in dev.
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "4000",
      },

      // Local-disk uploads served from the API's public URL when Cloudinary isn't configured
      // (e.g. production falls back to serving /uploads from pujaridekho.com itself).
      {
        protocol: "https",
        hostname: "pujaridekho.com",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "www.pujaridekho.com",
        pathname: "/uploads/**",
      },

      // Product and samagri photos shipped with the website (public/products, public/samagri),
      // stored as full URLs so the mobile app can load them too.
      ...["pujaridekho.com", "www.pujaridekho.com"].flatMap((hostname) =>
        ["/products/**", "/samagri/**"].map((pathname) => ({ protocol: "https" as const, hostname, pathname })),
      ),
    ],
  },
};

export default nextConfig;