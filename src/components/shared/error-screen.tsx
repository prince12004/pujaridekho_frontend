"use client";

import { useEffect, useState } from "react";

const RELOADED_KEY = "pd_error_reloaded_at";

// A piece of the page that did not download: weak network, or the site was updated while the tab was open.
const isLoadFailure = (error: Error) =>
  error.name === "ChunkLoadError" || /loading (css )?chunk|failed to load chunk|dynamically imported module|importing a module script/i.test(error.message);

/** Shown instead of Next's blank "Application error" page. Inline styles, so it works even if the CSS did not load. */
export function ErrorScreen({ error }: { error: Error }) {
  const [online, setOnline] = useState(true);
  const loadFailure = isLoadFailure(error);

  useEffect(() => {
    console.error(error);
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [error]);

  // Reload by itself once; the time stamp stops it looping if the file still won't load.
  useEffect(() => {
    if (!loadFailure || !online || !navigator.onLine) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(RELOADED_KEY) ?? 0) < 60_000) return;
      sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
    } catch {
      return;
    }
    window.location.reload();
  }, [loadFailure, online]);

  const [title, detail] = !online
    ? ["No internet connection", "Check your mobile data or Wi-Fi, then try again."]
    : loadFailure
      ? ["This page didn't load completely", "Your connection may be weak, or the website was just updated. Reloading usually fixes it."]
      : ["Something went wrong", "This is a problem on our side, not your internet. Please try again."];

  return (
    <div role="alert" style={{ minHeight: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: 24, textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
      <span aria-hidden style={{ width: 14, height: 14, borderRadius: "50%", background: online ? "#d97706" : "#dc2626" }} />
      <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>{title}</h1>
      <p style={{ margin: 0, maxWidth: 420, color: "#555" }}>{detail}</p>
      <button type="button" onClick={() => window.location.reload()} style={{ marginTop: 8, padding: "10px 24px", borderRadius: 999, border: 0, background: "#b8420f", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
        Try again
      </button>
    </div>
  );
}
