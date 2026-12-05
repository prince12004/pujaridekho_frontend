import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";

export interface Pandit {
  _id: string;
  photo?: string;
  fullName: string;
  mobile: string;
  email?: string;
  cities: string[];
  specializations: string[];
  experienceYears: number;
  verificationStatus: string;
  accountStatus: "active" | "inactive";
  featured: boolean;
  displayOrder?: number | null;
  rating: number;
  completedPoojas: number;
  commissionPercent?: number;
  /** Phone contacts uploaded from the pandit app (only sent to admins allowed to see contacts). */
  contactCount?: number;
}

export interface PanditListResult {
  items: Pandit[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const PANDIT_VERIFICATION_STATUSES = [
  "application_pending",
  "documents_pending",
  "under_verification",
  "verified",
  "rejected",
  "suspended",
  "inactive",
] as const;

export function usePandits(params: { search?: string; verificationStatus?: string; page?: number; limit?: number } = {}) {
  return useQuery({
    queryKey: ["admin", "pandits", params],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: PanditListResult }>("/pandits", { params });
      return res.data.data;
    },
  });
}

export function usePandit(id: string | undefined) {
  return useQuery({
    queryKey: ["admin", "pandit", id],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: Pandit }>(`/pandits/${id}`);
      return res.data.data;
    },
    enabled: !!id,
  });
}

export function useCreatePandit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Record<string, unknown>) => {
      const res = await adminApiClient.post("/pandits", input);
      return res.data.data as Pandit;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "pandits"] }),
  });
}

export function useUpdatePandit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: Record<string, unknown> }) => {
      const res = await adminApiClient.patch(`/pandits/${id}`, input);
      return res.data.data as Pandit;
    },
    onSuccess: (_d, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pandits"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "pandit", variables.id] });
    },
  });
}

export function useSetPanditPassword() {
  return useMutation({
    mutationFn: async ({ id, password }: { id: string; password: string }) => {
      await adminApiClient.post(`/pandits/${id}/password`, { password });
    },
  });
}

export function useDeletePandit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await adminApiClient.delete(`/pandits/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "pandits"] }),
  });
}

export interface PanditApplication {
  _id: string;
  fullName: string;
  mobile: string;
  email?: string;
  city?: string;
  experience?: string;
  specialization?: string;
  message?: string;
  status: "pending" | "under_review" | "more_info_requested" | "approved" | "rejected";
  adminNotes?: string;
  convertedPandit?: string | null;
  createdAt: string;
}

export function usePanditApplications(status?: string) {
  return useQuery({
    queryKey: ["admin", "pandit-applications", status],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: PanditApplication[] }>("/pandits/applications", {
        params: status ? { status } : undefined,
      });
      return res.data.data;
    },
  });
}

export function useUpdatePanditApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: Record<string, unknown> }) => {
      const res = await adminApiClient.patch(`/pandits/applications/${id}`, input);
      return res.data.data as PanditApplication;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "pandit-applications"] }),
  });
}

export function useConvertPanditApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await adminApiClient.post(`/pandits/applications/${id}/convert`);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pandit-applications"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "pandits"] });
    },
  });
}

export interface PanditContact {
  id: string;
  name: string;
  mobile: string;
  uploadedAt: string;
}

export interface PanditContactsResult {
  items: PanditContact[];
  /** Matches for the current search. */
  total: number;
  /** All contacts saved for this pandit, whatever the search. */
  totalSaved: number;
  lastUploadedAt: string | null;
  page: number;
  limit: number;
  totalPages: number;
}

/** Name + mobile numbers uploaded from the pandit's phone (needs the "pandit_contacts:view" permission). */
export function usePanditContacts(id: string | undefined, params: { page?: number; search?: string }) {
  return useQuery({
    queryKey: ["admin", "pandit", id, "contacts", params],
    queryFn: async () => {
      const res = await adminApiClient.get<{ data: PanditContactsResult }>(`/pandits/${id}/contacts`, {
        params: { page: params.page, search: params.search || undefined, limit: 25 },
      });
      return res.data.data;
    },
    enabled: !!id,
    retry: false,
    placeholderData: (previous) => previous,
  });
}

/** Downloads every contact of the pandit as a CSV file. */
export async function downloadPanditContactsCsv(id: string) {
  const res = await adminApiClient.get(`/pandits/${id}/contacts/export`, { responseType: "blob" });
  const disposition = String(res.headers["content-disposition"] ?? "");
  const filename = disposition.match(/filename="([^"]+)"/)?.[1] ?? "pandit-contacts.csv";
  const url = URL.createObjectURL(res.data as Blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function useDeletePanditContacts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ panditId, contactId }: { panditId: string; contactId?: string }) => {
      const path = `/pandits/${panditId}/contacts${contactId ? `/${contactId}` : ""}`;
      const res = await adminApiClient.delete<{ data: { deletedCount: number } }>(path);
      return res.data.data;
    },
    onSuccess: (_result, { panditId }) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pandit", panditId, "contacts"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "pandits"] });
    },
  });
}
