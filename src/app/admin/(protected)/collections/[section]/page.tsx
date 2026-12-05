import { notFound } from "next/navigation";
import { CollectionWorkspace, type Section } from "@/features/admin/components/collection-workspace";

const sections: Section[] = ["pandits", "pujas", "online", "offline", "settlements"];

export default async function CollectionsSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ panditId?: string }>;
}) {
  const [{ section }, query] = await Promise.all([params, searchParams]);
  if (!sections.includes(section as Section)) notFound();
  return <CollectionWorkspace section={section as Section} initialPanditId={query.panditId} />;
}
