"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AdvisorWorkspaceView } from "@/features/project-workspace";
import { ComingSoonCard, DashboardSkeleton } from "@/shared/components";

function AdvisorWorkspaceContent() {
  const searchParams = useSearchParams();
  const groupId = searchParams.get("groupId");
  if (!groupId) {
    return <ComingSoonCard title="Select a Group" description="Navigate here from My Groups by selecting a group to view its workspace." />;
  }
  return <AdvisorWorkspaceView groupId={groupId} />;
}

export default function AdvisorWorkspacePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AdvisorWorkspaceContent />
    </Suspense>
  );
}
