"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AdvisorWorkspaceView } from "@/features/project-workspace";
import { DashboardSkeleton } from "@/shared/components";

function AdvisorWorkspaceContent() {
  const searchParams = useSearchParams();
  const groupId = searchParams.get("groupId");
  return <AdvisorWorkspaceView groupId={groupId} />;
}

export default function AdvisorWorkspacePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AdvisorWorkspaceContent />
    </Suspense>
  );
}
