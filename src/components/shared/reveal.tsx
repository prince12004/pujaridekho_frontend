import { cn } from "@/lib/utils";

/**
 * Fade-up as the element scrolls into view — pure CSS (scroll-driven
 * animation), no JavaScript. Content is fully visible in the server HTML, so it
 * paints immediately (good LCP) and is never hidden from crawlers; browsers
 * without scroll-timeline support simply show it without animating.
 * (Previously framer-motion: everything started at opacity 0 until hydration.)
 */
export function Reveal({
  children,
  delay = 0,
  className,
  y = 24,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  return (
    <div
      className={cn("reveal-on-scroll", className)}
      style={{ "--reveal-y": `${y}px`, "--reveal-delay": `${Math.round(delay * 100)}%` } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
