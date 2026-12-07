"use client";

import { ErrorScreen } from "@/components/shared/error-screen";

export default function Error({ error }: { error: Error }) {
  return <ErrorScreen error={error} />;
}
