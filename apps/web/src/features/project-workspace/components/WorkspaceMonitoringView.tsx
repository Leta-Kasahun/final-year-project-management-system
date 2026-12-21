"use client";

import { USER_ROLES } from "@/constants";
import { AccessRestrictedState, DashboardSkeleton } from "@/shared/components";
import { useAuthStore } from "@/stores";
import { WorkspacesListView } from "./WorkspacesListView";

export function WorkspaceMonitoringView() {
  const user = useAuthStore((s) => s.user);

  if (!user) return <DashboardSkeleton />;

  if (
    user.role !== USER_ROLES.DEPARTMENT_HEAD &&
    user.role !== USER_ROLES.SUPER_ADMIN
  ) {
    return (
      <AccessRestrictedState description="Workspace monitoring is limited to Department Head." />
    );
  }

  return <WorkspacesListView title="Workspace Monitoring" canReview />;
}
