import { SERVER_API_URL } from "@/lib/server-env";

/**
 * Server-side GET of a public API list for the first render of listing pages,
 * so crawlers and first paint see real content. Returns undefined on any
 * failure — the client component then loads the data itself as before.
 */
export async function fetchPublic<T>(path: string, revalidate = 60): Promise<T | undefined> {
  try {
    const res = await fetch(`${SERVER_API_URL}${path}`, { next: { revalidate } });
    if (!res.ok) return undefined;
    return ((await res.json()).data ?? undefined) as T | undefined;
  } catch {
    return undefined;
  }
}
