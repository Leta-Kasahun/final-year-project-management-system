"use client";

import type { ReactNode } from "react";
import type { UserRole } from "@/constants";
import { AccessRestrictedState, DashboardSkeleton } from "@/shared/components";
import { useAuthStore } from "@/stores";

interface ReportingAccessGuardProps {
  roles: readonly UserRole[];
  children: ReactNode;
}

export function ReportingAccessGuard({
  roles,
  children,
}: ReportingAccessGuardProps) {
  const user = useAuthStore((state) => state.user);

  if (!user) return <DashboardSkeleton />;
  if (!roles.includes(user.role)) {
    return (
      <AccessRestrictedState description="Your account does not have permission to view this report." />
    );
  }
  return children;
}
