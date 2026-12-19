"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { USER_ROLES } from "@/constants/roles";
import { useMe } from "@/features/identity-access-mngt/auth";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { useAuthStore } from "@/stores";
import { StudentResultsWorkspace } from "./StudentResultsWorkspace";

const subscribeToClient = () => () => {};

export function StudentResultsAccess() {
  const isClient = useSyncExternalStore(subscribeToClient, () => true, () => false);
  return isClient ? <AuthenticatedStudentResults /> : <DashboardSkeleton />;
}

function AuthenticatedStudentResults() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const session = useMe();

  if (session.isPending) return <DashboardSkeleton />;
  if (session.isError) {
    return (
      <div className="space-y-3">
        <ErrorAlert title="Session unavailable" error={session.error} />
        <Button variant="outline" className="rounded-none" onClick={() => void session.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (
    !isAuthenticated ||
    !user ||
    session.data.id !== user.id ||
    session.data.role !== USER_ROLES.STUDENT ||
    user.role !== USER_ROLES.STUDENT ||
    !session.data.firstLoginCompleted ||
    !user.firstLoginCompleted ||
    session.data.mustChangePassword ||
    user.mustChangePassword
  ) {
    return (
      <ErrorAlert
        title="Access restricted"
        error="Only authenticated students can access their own published results."
      />
    );
  }

  return (
    <StudentResultsWorkspace
      key={`${user.id}:${USER_ROLES.STUDENT}`}
      actor={{ id: user.id, role: USER_ROLES.STUDENT }}
    />
  );
}
