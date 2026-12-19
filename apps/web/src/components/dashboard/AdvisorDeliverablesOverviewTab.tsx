"use client";

import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FolderOpen,
  GitBranch,
} from "lucide-react";
import { useWorkspaces } from "@/features/project-workspace/hooks";
import { useProposals } from "@/features/proposal-management/hooks";
import {
  BarList,
  ChartCard,
  DonutChart,
  KpiCard,
  KpiGrid,
  type DashboardSeriesItem,
} from "@/shared/components";

export function AdvisorDeliverablesOverviewTab() {
  const proposalsQuery = useProposals({ page: 1, limit: 50 });
  const workspacesQuery = useWorkspaces({ page: 1, limit: 50 });

  const isLoading = proposalsQuery.isLoading || workspacesQuery.isLoading;
  const proposals = proposalsQuery.data?.data ?? [];
  const workspaces = workspacesQuery.data?.data ?? [];

  const pendingProposals = proposals.filter(
    (p) => p.status === "PENDING_REVIEW",
  ).length;
  const approvedProposals = proposals.filter(
    (p) => p.status === "APPROVED",
  ).length;
  const srsPending = workspaces.filter((w) => w.srsStatus === "SUBMITTED").length;
  const srsApproved = workspaces.filter((w) => w.srsStatus === "APPROVED").length;
  const linkedRepos = workspaces.filter((w) => w.hasRepository).length;

  const proposalItems: DashboardSeriesItem[] = [
    { key: "approved", label: "Approved", value: approvedProposals, color: "#48B5E8" },
    { key: "pending", label: "Pending Review", value: pendingProposals, color: "#3A5578" },
    {
      key: "revision",
      label: "Revision Requested",
      value: proposals.filter((p) => p.status === "REVISION_REQUESTED").length,
      color: "#64748B",
    },
    {
      key: "rejected",
      label: "Rejected",
      value: proposals.filter((p) => p.status === "REJECTED").length,
      color: "#DC2626",
    },
  ];

  const srsItems: DashboardSeriesItem[] = [
    { key: "approved", label: "Approved", value: srsApproved, color: "#48B5E8" },
    { key: "pending", label: "Pending Review", value: srsPending, color: "#3A5578" },
    {
      key: "revision",
      label: "Revision Requested",
      value: workspaces.filter((w) => w.srsStatus === "REVISION_REQUESTED").length,
      color: "#64748B",
    },
    {
      key: "none",
      label: "Not Submitted",
      value: workspaces.filter((w) => !w.srsStatus).length,
      color: "#94A3B8",
    },
  ];

  return (
    <div className="space-y-4">
      <KpiGrid>
        <KpiCard
          label="Pending Proposals"
          value={pendingProposals}
          icon={Clock}
          tone="primary"
          hint={`${proposals.length} total`}
          isLoading={isLoading}
        />
        <KpiCard
          label="Approved Proposals"
          value={approvedProposals}
          icon={CheckCircle2}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Pending SRS Reviews"
          value={srsPending}
          icon={ClipboardCheck}
          tone="secondary"
          hint={`${srsApproved} SRS approved`}
          isLoading={isLoading}
        />
        <KpiCard
          label="GitHub Links"
          value={linkedRepos}
          icon={workspaces.length > 0 ? GitBranch : FolderOpen}
          tone="primary"
          progress={
            workspaces.length > 0
              ? Math.round((linkedRepos / workspaces.length) * 100)
              : 0
          }
          hint={`of ${workspaces.length} groups`}
          isLoading={isLoading}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="Assigned Group Proposals"
          isLoading={isLoading}
          isEmpty={proposals.length === 0}
        >
          <DonutChart items={proposalItems} totalLabel="Proposals" />
        </ChartCard>

        <ChartCard
          title="Assigned Group SRS Status"
          isLoading={isLoading}
          isEmpty={workspaces.length === 0}
        >
          <BarList items={srsItems} />
        </ChartCard>
      </div>
    </div>
  );
}
