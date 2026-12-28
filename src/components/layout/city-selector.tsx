"use client";

import { useState } from "react";
import { Check, LocateFixed, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SERVICE_CITIES } from "@/lib/service-cities";
import { useUserCity } from "@/providers/user-city-provider";

/** Header control: shows the city whose prices are displayed, lets the visitor use their
 * location or pick another of our cities. */
export function CitySelector() {
  const { city, setCity, detect, detecting } = useUserCity();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  async function useMyLocation() {
    setMessage("");
    const result = await detect();
    if (result === "ok") setOpen(false);
    else if (result === "outside") setMessage("We don't serve your area yet. Please pick a city below.");
    else if (result === "denied") setMessage("Location is blocked. Allow it in your browser, or pick a city below.");
    else setMessage("Location isn't available on this device. Please pick a city below.");
  }

  return (
    <div className="relative">
      <Button variant="ghost" size="sm" className="gap-1 text-secondary" onClick={() => setOpen((o) => !o)} aria-label="Choose your city">
        <MapPin className="size-4" />
        <span className="max-w-24 truncate text-sm font-semibold">{city ?? "Select city"}</span>
      </Button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-border bg-card p-2 shadow-lg">
          <button
            type="button"
            onClick={useMyLocation}
            disabled={detecting}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-primary hover:bg-muted disabled:opacity-60"
          >
            <LocateFixed className="size-4" />
            {detecting ? "Finding your city…" : "Use my current location"}
          </button>
          {message && <p className="px-2.5 pb-1 text-xs text-muted-foreground">{message}</p>}
          <ul className="mt-1 border-t border-border pt-1">
            {SERVICE_CITIES.map((c) => (
              <li key={c.name}>
                <button
                  type="button"
                  onClick={() => {
                    setCity(c.name);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm hover:bg-muted"
                >
                  {c.name}
                  {city === c.name && <Check className="size-4 text-primary" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
