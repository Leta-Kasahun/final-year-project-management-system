"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  NotebookPen,
  Users,
} from "lucide-react";
import { useAdvisorOverview } from "@/features/advisor-supervision/hooks";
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

export function AdvisorOverviewTab() {
  const overviewQuery = useAdvisorOverview();
  const proposalsQuery = useProposals({ page: 1, limit: 50 });
  const workspacesQuery = useWorkspaces({ page: 1, limit: 50 });

  const isLoading =
    overviewQuery.isLoading ||
    proposalsQuery.isLoading ||
    workspacesQuery.isLoading;

  const stats = overviewQuery.data?.data?.stats;
  const proposals = proposalsQuery.data?.data ?? [];
  const workspaces = workspacesQuery.data?.data ?? [];

  const pendingProposals = proposals.filter(
    (p) => p.status === "PENDING_REVIEW",
  ).length;
  const approvedProposals = proposals.filter(
    (p) => p.status === "APPROVED",
  ).length;
  const revisionProposals = proposals.filter(
    (p) => p.status === "REVISION_REQUESTED",
  ).length;

  const srsApproved = workspaces.filter(
    (w) => w.srsStatus === "APPROVED",
  ).length;
  const srsPending = workspaces.filter(
    (w) => w.srsStatus === "SUBMITTED",
  ).length;
  const srsRevision = workspaces.filter(
    (w) => w.srsStatus === "REVISION_REQUESTED",
  ).length;
  const srsNone = workspaces.filter((w) => !w.srsStatus).length;

  const reportItems: DashboardSeriesItem[] = [
    {
      key: "submitted",
      label: "Submitted Reports",
      value: stats?.submittedReports ?? 0,
      color: "#48B5E8",
    },
    {
      key: "draft",
      label: "Draft Reports",
      value: stats?.draftReports ?? 0,
      color: "#3A5578",
    },
    {
      key: "attention",
      label: "Groups Needing Attention",
      value: stats?.groupsRequiringAttention ?? 0,
      color: "#DC2626",
    },
  ];

  const reviewItems: DashboardSeriesItem[] = [
    {
      key: "approved",
      label: "Approved (Proposal + SRS)",
      value: approvedProposals + srsApproved,
      color: "#48B5E8",
    },
    {
      key: "pending",
      label: "Pending Review",
      value: pendingProposals + srsPending,
      color: "#3A5578",
    },
    {
      key: "revision",
      label: "Revision Requested",
      value: revisionProposals + srsRevision,
      color: "#64748B",
    },
    {
      key: "none",
      label: "SRS Not Submitted",
      value: srsNone,
      color: "#94A3B8",
    },
  ];

  return (
    <div className="space-y-4">
      <KpiGrid>
        <KpiCard
          label="Assigned Groups"
          value={stats?.assignedGroups ?? 0}
          icon={FolderKanban}
          tone="secondary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Students"
          value={stats?.totalStudents ?? 0}
          icon={Users}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Submitted Reports"
          value={stats?.submittedReports ?? 0}
          icon={NotebookPen}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Draft Reports"
          value={stats?.draftReports ?? 0}
          icon={ClipboardList}
          tone="neutral"
          isLoading={isLoading}
        />
        <KpiCard
          label="Overdue Tasks"
          value={stats?.overdueTasks ?? 0}
          icon={(stats?.overdueTasks ?? 0) > 0 ? AlertTriangle : CheckCircle2}
          tone={(stats?.overdueTasks ?? 0) > 0 ? "danger" : "neutral"}
          isLoading={isLoading}
        />
        <KpiCard
          label="Needs Attention"
          value={stats?.groupsRequiringAttention ?? 0}
          icon={CheckCircle2}
          tone={(stats?.groupsRequiringAttention ?? 0) > 0 ? "danger" : "neutral"}
          isLoading={isLoading}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="Deliverable Reviews"
          isLoading={isLoading}
          isEmpty={reviewItems.every((i) => i.value === 0)}
        >
          <DonutChart items={reviewItems} totalLabel="Items" />
        </ChartCard>

        <ChartCard
          title="Supervision Status"
          isLoading={isLoading}
          isEmpty={reportItems.every((i) => i.value === 0)}
        >
          <BarList items={reportItems} />
        </ChartCard>
      </div>
    </div>
  );
}
