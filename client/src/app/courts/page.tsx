import { Suspense } from "react";
import { CourtExplorer } from "@/components/court-explorer";
import { Loading } from "@/components/ui";
export const metadata = { title: "Find a court" };
export default function CourtsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <CourtExplorer />
    </Suspense>
  );
}
