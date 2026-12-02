import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Security headers for every response. (CSP is limited to frame-ancestors so
  // existing scripts — payments, analytics — keep working.)
  async headers() {
    return [
      {
        // Images in /public were re-validated on every visit (max-age=0).
        source: "/:file(.*\\.(?:png|jpg|jpeg|webp|avif|svg|ico))",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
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
    // Keep optimised images for 30 days (default 60s re-encodes them constantly).
    minimumCacheTTL: 2592000,
    // Every quality used in <Image quality={…}> must be listed, or that image 400s.
    qualities: [40, 60, 65, 70, 75],
    // Largest variant 1920px; the thumbnail sizes (512 etc.) serve card and avatar images.
    deviceSizes: [640, 750, 828, 1080, 1280, 1920],
    imageSizes: [64, 128, 256, 384, 512],
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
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
        ["/products/**", "/samagri/**", "/hero/**", "/team/**"].map((pathname) => ({ protocol: "https" as const, hostname, pathname })),
      ),
    ],
  },
};

export default nextConfig;