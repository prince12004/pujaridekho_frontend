import { useQuery } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";

export interface SidebarCounts {
  since: string;
  bookings: number | null;
  enquiries: number | null;
  homeLeads: number | null;
  // All bookings still waiting for payment (not limited to 24 hours).
  awaitingPayment: number | null;
}

// New items from the last 24 hours, refreshed every minute while the admin is open.
export function useSidebarCounts() {
  return useQuery({
    queryKey: ["admin", "sidebar-counts"],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: SidebarCounts }>("/dashboard/sidebar-counts");
      return res.data.data;
    },
    refetchInterval: 60_000,
  });
}
