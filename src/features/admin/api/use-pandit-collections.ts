import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";

export interface CollectionSummary {
  totalPayable: number;
  collectedByPandit: number;
  reportedByPandit: number;
  settledWithAdmin: number;
  onlineCollected: number;
  platformOnlineCollected: number;
  offlineCollected: number;
  pendingToCollect: number;
  panditShare: number;
  adminCommission: number;
  remainingPending: number;
}

export interface CollectionBooking {
  id: string;
  bookingId: string;
  quantity: number;
  panditId: string;
  panditName: string;
  pujaName: string;
  customerName: string;
  bookingDate: string;
  completedAt: string;
  totalAmount: number;
  onlineAmount: number;
  platformOnlineAmount: number;
  panditOnlineReported: number;
  offlineAmount: number;
  reportedAmount: number;
  submittedToAdmin: number;
  settledAmount: number;
  commission: number;
  panditShare: number;
  pendingAmount: number;
  paymentType: "online" | "offline" | "mixed" | "unrecorded";
  paymentStatus: string;
  settlementStatus: "pending" | "partially_settled" | "settled";
}

export interface CollectionPanditSummary extends CollectionSummary {
  panditId: string;
  panditName: string;
  mobile: string;
  bookingCount: number;
  pujaCount: number;
}

export interface CollectionSettlement {
  id: string;
  panditId: string;
  panditName: string;
  amount: number;
  method: string;
  transactionRef: string | null;
  remarks: string;
  source: string;
  recordedBy: string | null;
  paidAt: string;
  bookings: { id: string; bookingId: string; amount: number }[];
}

export interface CollectionPage<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary?: CollectionSummary;
}

export interface CollectionFilters {
  panditId?: string;
  panditName?: string;
  pujaName?: string;
  bookingId?: string;
  from?: string;
  to?: string;
  paymentType?: string;
  status?: string;
  page?: number;
  limit?: number;
  view?: "all" | "online" | "offline" | "settlements";
}

export interface CollectionOverview {
  summary: CollectionSummary;
  pandits: CollectionPanditSummary[];
  bookingCount: number;
}

export interface PanditCollectionLedger {
  summary: CollectionSummary;
  bookings: CollectionPage<CollectionBooking>;
  settlements: CollectionPage<CollectionSettlement>;
}

export function useCollectionOverview(filters: CollectionFilters = {}, enabled = true) {
  return useQuery({
    queryKey: ["admin", "pandit-collections", "overview", filters],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: CollectionOverview }>("/pandit-collections/overview", { params: filters });
      return res.data.data;
    },
    enabled,
  });
}

export function useCollectionBookings(filters: CollectionFilters = {}, enabled = true) {
  return useQuery({
    queryKey: ["admin", "pandit-collections", "bookings", filters],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: CollectionPage<CollectionBooking> }>("/pandit-collections/bookings", { params: filters });
      return res.data.data;
    },
    enabled,
  });
}

export function useCollectionSettlements(filters: CollectionFilters = {}, enabled = true) {
  return useQuery({
    queryKey: ["admin", "pandit-collections", "settlements", filters],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: CollectionPage<CollectionSettlement> }>("/pandit-collections/settlements", { params: filters });
      return res.data.data;
    },
    enabled,
  });
}

export function usePanditCollectionLedger(id: string | undefined, filters: CollectionFilters = {}) {
  return useQuery({
    queryKey: ["admin", "pandit-collections", id, filters],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: PanditCollectionLedger }>(`/pandit-collections/${id}`, { params: filters });
      return res.data.data;
    },
    enabled: Boolean(id),
  });
}

export function useRecordCollectionSettlement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      panditId: string;
      amount: number;
      method: string;
      transactionRef?: string;
      remarks?: string;
      idempotencyKey: string;
      settlementDate?: string;
    }) => {
      const res = await adminApiClient.post("/pandit-collections/settlements", input);
      return res.data.data as CollectionSettlement;
    },
    onSuccess: (_data, input) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pandit-collections"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "pandit", input.panditId] });
    },
  });
}

export async function downloadCollectionReport(filters: CollectionFilters, format: "xls" | "pdf") {
  const res = await adminApiClient.get("/pandit-collections/export", {
    params: { ...filters, format },
    responseType: "blob",
  });
  const disposition = String(res.headers["content-disposition"] ?? "");
  const fallback = format === "xls" ? "pandit-collections.xls" : "pandit-collections.pdf";
  const filename = disposition.match(/filename="([^"]+)"/)?.[1] ?? fallback;
  const url = URL.createObjectURL(res.data as Blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
