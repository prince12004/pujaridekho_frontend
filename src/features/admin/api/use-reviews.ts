import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";

export interface Review {
  _id: string;
  entityType: "pooja" | "festival" | "pandit" | "product";
  source?: "customer" | "admin";
  entityId: string;
  customerName: string;
  rating: number;
  comment: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export function useReviews(status?: string) {
  return useQuery({
    queryKey: ["admin", "reviews", status],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: Review[] }>("/reviews", { params: status ? { status } : undefined });
      return res.data.data;
    },
  });
}

export function useUpdateReviewStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await adminApiClient.patch(`/reviews/${id}`, { status });
      return res.data.data as Review;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] }),
  });
}

export function useDeleteReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await adminApiClient.delete(`/reviews/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] }),
  });
}

export interface ReviewTarget {
  entityType: "pooja" | "festival" | "pandit";
  entityId: string;
  label: string;
}

export function useBookingReviews(bookingId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "reviews", "booking", bookingId],
    enabled,
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: { canAdd: boolean; targets: ReviewTarget[]; reviews: (Review & { entityId: string })[] } }>(
        `/reviews/booking/${bookingId}`,
      );
      return res.data.data;
    },
  });
}

export function useAddBookingReview(bookingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { entityType: string; entityId: string; rating: number; comment: string; status: "approved" | "pending" }) => {
      await adminApiClient.post(`/reviews/booking/${bookingId}`, input);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] }),
  });
}
