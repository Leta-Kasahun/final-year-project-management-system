"use client";

import { DashboardSkeleton } from "@/shared/components";
import { USER_ROLES } from "@/constants";
import {
  AdvisorSupervisionWorkspace,
  DepartmentSupervisionWorkspace,
} from "@/features/advisor-supervision";
import { useAuthStore } from "@/stores";

export default function SupervisionPage() {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return <DashboardSkeleton />;
  }

  if (user.role === USER_ROLES.ADVISOR) {
    return <AdvisorSupervisionWorkspace />;
  }

  if (user.role === USER_ROLES.DEPARTMENT_HEAD) {
    return <DepartmentSupervisionWorkspace />;
  }

  return (
    <div className="border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
      Weekly supervision is only available to advisors and department heads.
    </div>
  );
}
