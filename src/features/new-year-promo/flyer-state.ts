"use client";

import { useSyncExternalStore } from "react";

// New Year special: Hanuman Ji Chola Offering flyer. Shown once per browser session
// (first thing a visitor sees), until FLYER_END.
export const FLYER_IMAGE = "/promo/hanuman-chola-251-newyear-v3.jpg";
export const FLYER_LINK = "/poojas/hanuman-ji-chola-offering";
export const FLYER_END = new Date("2027-01-07T23:59:59+05:30");
const KEY = "pd_newyear_flyer_seen";
const EVENT = "pd-newyear-flyer";

function read(): boolean {
  try {
    return window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function markFlyerSeen() {
  try {
    window.sessionStorage.setItem(KEY, "1");
  } catch {
    /* private mode: it just shows again next time */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

/** true while the flyer still has to be shown (or is on screen) in this session. */
export function useFlyerPending(): boolean {
  const seen = useSyncExternalStore(subscribe, read, () => true);
  return !seen && Date.now() <= FLYER_END.getTime();
}
