"use client";

import { useSyncExternalStore } from "react";
import { useMe } from "@/features/identity-access-mngt/auth";
import { Button } from "@/components/ui/button";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { useAuthStore } from "@/stores";
import type { ResultWorkspaceRole } from "../utils/result-permissions";
import { ResultManagementWorkspace } from "./ResultManagementWorkspace";

const subscribeToClient = () => () => {};

export function ResultWorkspaceAccess({ role }: { role: ResultWorkspaceRole }) {
  return <HydratedResults role={role} />;
}

function HydratedResults({ role }: { role: ResultWorkspaceRole }) {
  // The result gate reads the persisted session after the static shell hydrates.
  const isClient = useSyncExternalStore(subscribeToClient, () => true, () => false);

  return isClient ? <AuthenticatedResults role={role} /> : <DashboardSkeleton />;
}

function AuthenticatedResults({ role }: { role: ResultWorkspaceRole }) {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const session = useMe();

  if (session.isPending) return <DashboardSkeleton />;
  if (session.isError) {
    return (
      <div className="space-y-3">
        <ErrorAlert title="Session unavailable" error={session.error} />
        <Button variant="outline" onClick={() => void session.refetch()}>Retry</Button>
      </div>
    );
  }

  if (
    !isAuthenticated ||
    !user ||
    session.data.id !== user.id ||
    session.data.role !== role ||
    user.role !== role ||
    !session.data.firstLoginCompleted ||
    !user.firstLoginCompleted ||
    session.data.mustChangePassword ||
    user.mustChangePassword
  ) {
    return (
      <ErrorAlert
        title="Access restricted"
        error="You do not have permission to access this result workspace."
      />
    );
  }

  return <ResultManagementWorkspace key={`${user.id}:${role}`} actor={{ id: user.id, role }} />;
}
