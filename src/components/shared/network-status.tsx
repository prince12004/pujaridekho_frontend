"use client";

import { useEffect, useState } from "react";
import { Wifi, WifiOff, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type Status = "good" | "slow" | "unreachable" | "offline";

const SLOW_MS = 2500;
const TIMEOUT_MS = 8000;

const VIEW: Record<Status, { label: string; className: string; Icon: typeof Wifi }> = {
  good: { label: "Internet connected", className: "bg-green-600", Icon: Wifi },
  slow: { label: "Slow or unstable internet", className: "bg-amber-500", Icon: TriangleAlert },
  unreachable: { label: "Can't reach PujariDekho", className: "bg-red-600", Icon: WifiOff },
  offline: { label: "No internet connection", className: "bg-red-600", Icon: WifiOff },
};

/**
 * Green / amber / red connection indicator. The browser only knows whether a
 * network is attached, so a tiny request to our own site checks that it works.
 */
export function NetworkStatus() {
  const [status, setStatus] = useState<Status>("good");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;
    let latest = 0;
    let stopped = false;

    const check = async () => {
      clearTimeout(timer);
      const run = ++latest;
      let next: Status = "good";
      if (!navigator.onLine) {
        next = "offline";
      } else if (document.visibilityState === "visible") {
        const abort = new AbortController();
        const limit = setTimeout(() => abort.abort(), TIMEOUT_MS);
        const started = performance.now();
        try {
          await fetch(`/robots.txt?ping=${Date.now()}`, { method: "HEAD", cache: "no-store", signal: abort.signal });
          failures = 0;
          const type = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType;
          if (performance.now() - started > SLOW_MS || type === "2g" || type === "slow-2g") next = "slow";
        } catch {
          // One lost request is "unstable"; two in a row is "unreachable".
          next = ++failures > 1 ? "unreachable" : "slow";
        } finally {
          clearTimeout(limit);
        }
      } else {
        timer = setTimeout(check, 30_000);
        return;
      }
      if (stopped || run !== latest) return;
      setStatus(next);
      timer = setTimeout(check, next === "good" ? 30_000 : 8_000);
    };

    check();
    const events = ["online", "offline"] as const;
    events.forEach((e) => window.addEventListener(e, check));
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, check));
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  const { label, className, Icon } = VIEW[status];
  return (
    <div
      role="status"
      aria-label={label}
      title={label}
      data-network={status}
      className={cn(
        "pointer-events-none fixed bottom-20 left-3 z-[100] flex items-center gap-2 rounded-full text-xs font-semibold text-white shadow-lg md:bottom-3",
        status === "good" ? "size-7 justify-center opacity-90" : "px-3 py-2",
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
      {status === "good" ? null : label}
    </div>
  );
}
