import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";

export type CouponPlatform = "website" | "android_app" | "ios_app";

export interface Coupon {
  _id: string;
  code: string;
  description?: string;
  type: "percentage" | "flat" | "full";
  value: number;
  component: "total" | "pandit" | "samagri";
  minOrderValue: number;
  maxDiscount?: number;
  applicableTo: "all" | "poojas" | "products";
  platforms: CouponPlatform[];
  categories: string[];
  firstBookingOnly: boolean;
  validFrom?: string;
  validTo?: string;
  usageLimit?: number;
  perUserLimit?: number;
  usedCount: number;
  reservedCount: number;
  status: "active" | "inactive";
  isAppOffer: boolean;
}

export const PLATFORM_LABELS: Record<string, string> = { website: "Website", android_app: "Android app", ios_app: "iOS app" };

export function useCoupons() {
  return useQuery({
    queryKey: ["admin", "coupons"],
    queryFn: async () => (await adminApiClient.get<{ data: Coupon[] }>("/coupons")).data.data,
  });
}

export function useCreateCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Record<string, unknown>) => (await adminApiClient.post("/coupons", input)).data.data as Coupon,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] }),
  });
}

export function useUpdateCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: Record<string, unknown> }) => (await adminApiClient.patch(`/coupons/${id}`, input)).data.data as Coupon,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] }),
  });
}

export interface Redemption {
  _id: string;
  couponCode: string;
  status: "reserved" | "redeemed" | "released";
  platform: CouponPlatform;
  discountAmount: number;
  bookingAmount: number;
  createdAt: string;
  redeemedAt: string | null;
  booking: string;
  bookingId: string | null;
  customerName: string | null;
  customerMobile: string | null;
  bookingStatus: string | null;
  paymentStatus: string | null;
}

export interface RedemptionParams {
  page?: number;
  code?: string;
  platform?: string;
  status?: string;
  from?: string;
  to?: string;
  search?: string;
}

export function useRedemptions(params: RedemptionParams) {
  return useQuery({
    queryKey: ["admin", "coupons", "redemptions", params],
    queryFn: async () =>
      (await adminApiClient.get<{ data: { items: Redemption[]; total: number; totalPages: number; limit: number } }>("/coupons/redemptions", { params })).data.data,
  });
}

export interface CouponDashboard {
  coupons: { total: number; active: number; expired: number };
  redemptions: { total: number; discountGiven: number };
  byPlatform: Record<"website" | "android" | "ios", { redemptions: number; discount: number }>;
  topCoupons: { code: string; redemptions: number; discount: number }[];
  appOffer: {
    code: string | null;
    discountValue: number | null;
    redemptions: number;
    appCustomersWhoBooked: number;
    appBookings: number;
    paidAppBookings: number;
    appRevenue: number;
    androidBookings: number;
    iosBookings: number;
    websiteBookings: number;
    conversionRate: number;
  };
}

export function useCouponDashboard(params: { from?: string; to?: string }) {
  return useQuery({
    queryKey: ["admin", "coupons", "dashboard", params],
    queryFn: async () => (await adminApiClient.get<{ data: CouponDashboard }>("/coupons/dashboard", { params })).data.data,
  });
}

/** Downloads the filtered history as a CSV file (the request carries the admin login). */
export async function downloadRedemptionsCsv(params: RedemptionParams) {
  const res = await adminApiClient.get("/coupons/redemptions/export", { params, responseType: "blob" });
  const url = URL.createObjectURL(res.data as Blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `coupon-redemptions-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
