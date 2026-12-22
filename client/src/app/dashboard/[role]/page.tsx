import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Dashboard } from "@/components/dashboard";
import { Loading } from "@/components/ui";
import type { Role } from "@/lib/types";
export const metadata = { title: "Your clubhouse" };
export default async function DashboardPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  if (!["player", "owner", "admin"].includes(role)) notFound();
  return (
    <Suspense fallback={<Loading />}>
      <Dashboard role={role as Role} />
    </Suspense>
  );
}
