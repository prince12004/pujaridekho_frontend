"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { nearestServiceCity, SERVICE_CITIES } from "@/lib/service-cities";

const CITY_KEY = "pd_user_city";
const ASKED_KEY = "pd_city_asked";

type DetectResult = "ok" | "denied" | "outside" | "unsupported";

interface UserCityValue {
  /** The city whose prices the site shows; null until we know it. */
  city: string | null;
  setCity: (city: string) => void;
  detect: () => Promise<DetectResult>;
  detecting: boolean;
}

const UserCityContext = createContext<UserCityValue>({
  city: null,
  setCity: () => {},
  detect: async () => "unsupported",
  detecting: false,
});

export function UserCityProvider({ children }: { children: React.ReactNode }) {
  const [city, setCityState] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);

  const setCity = useCallback((next: string) => {
    if (!SERVICE_CITIES.some((c) => c.name === next)) return;
    setCityState(next);
    try {
      window.localStorage.setItem(CITY_KEY, next);
    } catch {}
  }, []);

  const detect = useCallback(async (): Promise<DetectResult> => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return "unsupported";
    setDetecting(true);
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10_000, maximumAge: 10 * 60_000 }),
      );
      const found = nearestServiceCity(pos.coords.latitude, pos.coords.longitude);
      if (!found) return "outside";
      setCity(found);
      return "ok";
    } catch {
      return "denied";
    } finally {
      setDetecting(false);
    }
  }, [setCity]);

  // Remembered city first; otherwise ask for the location once, on the first visit.
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(CITY_KEY);
    } catch {}
    if (saved && SERVICE_CITIES.some((c) => c.name === saved)) {
      setCityState(saved);
      return;
    }
    let asked = false;
    try {
      asked = window.localStorage.getItem(ASKED_KEY) === "1";
      window.localStorage.setItem(ASKED_KEY, "1");
    } catch {}
    if (!asked) void detect();
  }, [detect]);

  return <UserCityContext.Provider value={{ city, setCity, detect, detecting }}>{children}</UserCityContext.Provider>;
}

export function useUserCity() {
  return useContext(UserCityContext);
}
