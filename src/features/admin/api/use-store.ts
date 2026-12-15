import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";

// Pandit Store (the in-app shop for pandits). Lists come back as { data, page, total_pages }.

export interface StoreProduct {
  id: string;
  name: string;
  description: string;
  image_url: string;
  price: number;
  mrp: number;
  category: string;
  unit: string;
  in_stock: boolean;
  stock_qty: number | null;
  is_active: boolean;
}

export interface StoreOrder {
  id: string;
  items: { name: string; image_url: string; price: number; quantity: number }[];
  subtotal: number;
  discount: number;
  total: number;
  status: string;
  payment_method: "GATEWAY" | "PAY_AT_SHOP";
  payment_status: "unpaid" | "paid" | "refund_pending" | "refunded";
  redemption_code: string | null;
  redemption_expires_at: string | null;
  created_at: string;
  pandit_name: string | null;
  pandit_mobile: string | null;
  stock_shortfall: boolean;
}

export interface StoreShop {
  id: string;
  name: string;
  key_preview: string;
  is_active: boolean;
}

export type StoreProductInput = {
  name: string;
  description: string;
  price: number;
  mrp?: number;
  category: string;
  unit: string;
  stock_qty: number | null;
  in_stock: boolean;
  image_url: string;
};

interface Paged<T> {
  data: T[];
  page: number;
  total_pages: number;
}

export function useStoreProducts(params: { search?: string; category?: string; page?: number }) {
  return useQuery({
    queryKey: ["admin", "store", "products", params],
    queryFn: async () => (await adminApiClient.get<Paged<StoreProduct>>("/store/products", { params: { ...params, page_size: 20 } })).data,
  });
}

export function useStoreCategories() {
  return useQuery({
    queryKey: ["admin", "store", "categories"],
    queryFn: async () => (await adminApiClient.get<{ data: { id: string; name: string }[] }>("/store/categories")).data.data,
  });
}

function useStoreMutation<TInput, TOut = unknown>(fn: (input: TInput) => Promise<TOut>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "store"] }),
  });
}

export const useCreateStoreProduct = () =>
  useStoreMutation(async (input: StoreProductInput) => (await adminApiClient.post("/store/products", input)).data.data as StoreProduct);

export const useUpdateStoreProduct = () =>
  useStoreMutation(async ({ id, input }: { id: string; input: StoreProductInput }) => (await adminApiClient.put(`/store/products/${id}`, input)).data.data as StoreProduct);

export const useRemoveStoreProduct = () =>
  useStoreMutation(async (id: string) => (await adminApiClient.delete(`/store/products/${id}`)).data.data as StoreProduct);

export const useCreateStoreCategory = () =>
  useStoreMutation(async (name: string) => (await adminApiClient.post("/store/categories", { name })).data.data);

export const useDeleteStoreCategory = () => useStoreMutation(async (id: string) => (await adminApiClient.delete(`/store/categories/${id}`)).data);

export function useStoreOrders(params: { status?: string; page?: number }) {
  return useQuery({
    queryKey: ["admin", "store", "orders", params],
    queryFn: async () => (await adminApiClient.get<Paged<StoreOrder>>("/store/orders", { params: { ...params, page_size: 20 } })).data,
  });
}

export const useUpdateStoreOrder = () =>
  useStoreMutation(async ({ id, input }: { id: string; input: { status?: string; payment_status?: "refunded" } }) =>
    (await adminApiClient.patch(`/store/orders/${id}`, input)).data.data as StoreOrder,
  );

export function useStoreShops() {
  return useQuery({
    queryKey: ["admin", "store", "shops"],
    queryFn: async () => (await adminApiClient.get<{ data: StoreShop[] }>("/store/shops")).data.data,
  });
}

export const useCreateStoreShop = () =>
  useStoreMutation(async (name: string) => (await adminApiClient.post("/store/shops", { name })).data.data as { id: string; name: string; api_key: string });

export const useRotateStoreShopKey = () =>
  useStoreMutation(async (id: string) => (await adminApiClient.post(`/store/shops/${id}/rotate-key`)).data.data as { id: string; name: string; api_key: string });

export const useSetStoreShopActive = () =>
  useStoreMutation(async ({ id, is_active }: { id: string; is_active: boolean }) => (await adminApiClient.patch(`/store/shops/${id}`, { is_active })).data.data);
