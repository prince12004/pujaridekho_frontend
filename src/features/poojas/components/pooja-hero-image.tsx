"use client";

import { useCallback, useState } from "react";

/**
 * Hero image for the pooja page. Wide images fill the frame (cover) as before.
 * Tall/portrait images would lose their top and bottom in a wide frame, so they
 * are shown whole (contain) over a blurred copy of themselves instead.
 */
export function PoojaHeroImage({ src, alt }: { src: string; alt: string }) {
  const [portrait, setPortrait] = useState(false);

  const check = useCallback((img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth > 0) {
      setPortrait(img.naturalWidth / img.naturalHeight < 1.2);
    }
  }, []);

  return (
    <>
      {portrait ? (
        <img
          src={src}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl"
        />
      ) : null}
      <img
        ref={check}
        src={src}
        alt={alt}
        fetchPriority="high"
        onLoad={(e) => check(e.currentTarget)}
        className={
          portrait
            ? "relative h-full w-full object-contain"
            : "h-full w-full object-cover"
        }
      />
    </>
  );
}
