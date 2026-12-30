"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { FLYER_IMAGE, FLYER_LINK, markFlyerSeen, useFlyerPending } from "@/features/new-year-promo/flyer-state";

/**
 * New Year flyer: opens first on the home page and the pujas list. Tapping the flyer or
 * "Book Now" goes to the puja's booking page; closing it lets the app offer pop-up follow.
 */
export function NewYearFlyerPopup() {
  const pathname = usePathname();
  const pending = useFlyerPending();
  const [open, setOpen] = useState(false);
  const onPage = pathname === "/" || pathname === "/poojas";

  useEffect(() => {
    if (!onPage || !pending) return;
    const timer = window.setTimeout(() => setOpen(true), 600);
    return () => window.clearTimeout(timer);
  }, [onPage, pending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The pop-up lives in the shared layout, so it must also hide once the visitor has left the home / pujas list.
  if (!open || !onPage) return null;
  function close() {
    setOpen(false);
    markFlyerSeen();
  }
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="New Year special: Hanuman Ji Chola Offering"
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[94vh] w-full max-w-md flex-col items-center gap-3"
      >
        <div className="relative flex min-h-0 max-w-full">
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-2.5 top-2.5 z-10 flex size-9 items-center justify-center rounded-full bg-[#5a1408]/85 text-[#ffd76a] shadow-lg ring-2 ring-[#ffd76a] backdrop-blur-sm transition hover:scale-110 hover:bg-[#5a1408] focus-visible:outline-none focus-visible:ring-4"
          >
            <X size={18} strokeWidth={3} />
          </button>
          <Link href={FLYER_LINK} onClick={close} className="block min-h-0 overflow-hidden rounded-[10px] shadow-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={FLYER_IMAGE}
              alt="New Year special: Hanuman Ji Chola Offering at just ₹251"
              className="max-h-[78vh] w-auto max-w-full object-contain"
            />
          </Link>
        </div>
        <Link
          href={FLYER_LINK}
          onClick={close}
          className="rounded-full bg-[#ffd76a] px-10 py-3 text-base font-extrabold text-[#7a1f0b] shadow-lg"
        >
          Book Now
        </Link>
      </div>
    </div>
  );
}
