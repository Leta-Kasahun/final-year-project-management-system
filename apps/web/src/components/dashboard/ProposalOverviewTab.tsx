"use client";

import {
  CheckCircle2,
  Clock,
  FileText,
  RotateCcw,
} from "lucide-react";
import { useProposals } from "@/features/proposal-management/hooks";
import {
  BarList,
  ChartCard,
  DonutChart,
  KpiCard,
  KpiGrid,
  type DashboardSeriesItem,
} from "@/shared/components";

export function ProposalOverviewTab() {
  const proposalsQuery = useProposals({ page: 1, limit: 100 });
  const isLoading = proposalsQuery.isLoading;
  const proposals = proposalsQuery.data?.data ?? [];

  const total = proposals.length;
  const pending = proposals.filter((p) => p.status === "PENDING_REVIEW").length;
  const approved = proposals.filter((p) => p.status === "APPROVED").length;
  const revision = proposals.filter(
    (p) => p.status === "REVISION_REQUESTED",
  ).length;
  const rejected = proposals.filter((p) => p.status === "REJECTED").length;

  const approvedPct = total > 0 ? Math.round((approved / total) * 100) : 0;
  const pendingPct = total > 0 ? Math.round((pending / total) * 100) : 0;

  const statusItems: DashboardSeriesItem[] = [
    { key: "APPROVED", label: "Approved", value: approved, color: "#48B5E8" },
    {
      key: "PENDING_REVIEW",
      label: "Pending Review",
      value: pending,
      color: "#3A5578",
    },
    {
      key: "REVISION_REQUESTED",
      label: "Revision Requested",
      value: revision,
      color: "#64748B",
    },
    { key: "REJECTED", label: "Rejected", value: rejected, color: "#DC2626" },
  ];

  return (
    <div className="space-y-4">
      <KpiGrid>
        <KpiCard
          label="Total Proposals"
          value={total}
          icon={FileText}
          tone="secondary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Pending Review"
          value={pending}
          icon={Clock}
          tone="primary"
          progress={pendingPct}
          hint={`${pendingPct}% awaiting decision`}
          isLoading={isLoading}
        />
        <KpiCard
          label="Approved"
          value={approved}
          icon={CheckCircle2}
          tone="primary"
          progress={approvedPct}
          hint={`${approvedPct}% approved`}
          isLoading={isLoading}
        />
        <KpiCard
          label="Revision / Rejected"
          value={revision + rejected}
          icon={RotateCcw}
          tone={rejected > 0 ? "danger" : "neutral"}
          hint={`${revision} revision · ${rejected} rejected`}
          isLoading={isLoading}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="Proposal Outcomes"
          isLoading={isLoading}
          isEmpty={total === 0}
        >
          <DonutChart items={statusItems} totalLabel="Proposals" />
        </ChartCard>

        <ChartCard
          title="Queue Breakdown"
          isLoading={isLoading}
          isEmpty={total === 0}
        >
          <BarList items={statusItems} />
        </ChartCard>
      </div>
    </div>
  );
}
