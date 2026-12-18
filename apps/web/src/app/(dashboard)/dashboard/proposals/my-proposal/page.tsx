import { Suspense } from "react";
import { StudentProposalWorkspace } from "@/features/proposal-management";
import { DashboardSkeleton } from "@/shared/components";

export default function MyProposalPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <StudentProposalWorkspace />
    </Suspense>
  );
}
