import { Suspense } from "react";
import { AcademicGroupsWorkspace } from "@/features/academic-administration";
import { DashboardSkeleton } from "@/shared/components";

export default function AcademicGroupsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AcademicGroupsWorkspace />
    </Suspense>
  );
}
