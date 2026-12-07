"use client";

import { ErrorScreen } from "@/components/shared/error-screen";

// Used when the root layout itself fails, so it must bring its own <html>.
export default function GlobalError({ error }: { error: Error }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <ErrorScreen error={error} />
      </body>
    </html>
  );
}
