import { CourtDetail } from "@/components/court-detail";
export default async function CourtPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CourtDetail id={id} />;
}
