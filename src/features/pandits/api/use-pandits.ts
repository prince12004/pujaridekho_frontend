import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface PublicPandit {
    _id: string;
    fullName: string;
    photo?: string;
    cities: string[];
    specializations: string[];
    languages: string[];
    rating: number;
    completedPoojas?: number;
    slug?: string;
    experienceYears?: number;
    reviewCount?: number;
}

export interface PublicPanditListResult {
    items: PublicPandit[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export function usePandits(
    params: { search?: string; city?: string; page?: number; limit?: number } = {},
    options: { enabled?: boolean; initialData?: PublicPanditListResult } = {},
) {
    return useQuery<PublicPanditListResult, Error>({
        queryKey: ["public", "pandits", params],
        queryFn: async () => {
            const res = await apiClient.get<{ data: PublicPanditListResult }>("/pandits", { params });
            return res.data.data;
        },
        enabled: options.enabled,
        // Server-rendered first page, so crawlers and first paint get real content.
        initialData: options.initialData,
    });
}
