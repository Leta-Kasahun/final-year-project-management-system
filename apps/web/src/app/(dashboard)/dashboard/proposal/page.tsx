import { Suspense } from "react";
import { ProposalsWorkspace } from "@/features/proposal-management";
import { DashboardSkeleton } from "@/shared/components";

export default function ProposalDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ProposalsWorkspace />
    </Suspense>
  );
}
