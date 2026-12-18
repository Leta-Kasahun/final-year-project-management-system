"use client";

import {
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  RotateCcw,
} from "lucide-react";
import { useSubmissionApprovalStats } from "@/features/reporting/hooks/use-reporting";
import {
  BarList,
  ChartCard,
  DonutChart,
  KpiCard,
  KpiGrid,
  type DashboardSeriesItem,
} from "@/shared/components";

export function SubmissionsOverviewTab() {
  const report = useSubmissionApprovalStats({});
  const data = report.data;
  const isLoading = report.isLoading;

  const approved = data?.approvalsByDecision.APPROVED ?? 0;
  const revision = data?.approvalsByDecision.REVISION_REQUIRED ?? 0;
  const rejected = data?.approvalsByDecision.REJECTED ?? 0;
  const totalReviews = data?.totals.reviews ?? 0;

  const approvalPct =
    totalReviews > 0 ? Math.round((approved / totalReviews) * 100) : 0;

  const decisionItems: DashboardSeriesItem[] = [
    { key: "APPROVED", label: "Approved", value: approved, color: "#48B5E8" },
    {
      key: "REVISION_REQUIRED",
      label: "Revision Required",
      value: revision,
      color: "#3A5578",
    },
    { key: "REJECTED", label: "Rejected", value: rejected, color: "#DC2626" },
  ];

  const sumByType = (target: "TITLE" | "PROPOSAL" | "SRS") =>
    (data?.submissionsByTypeAndStatus ?? [])
      .filter((r) => r.type === target)
      .reduce((acc, r) => acc + r.count, 0);

  const stageItems: DashboardSeriesItem[] = [
    {
      key: "TITLE",
      label: "Project Titles",
      value: sumByType("TITLE"),
      color: "#3A5578",
    },
    {
      key: "PROPOSAL",
      label: "Proposals",
      value: sumByType("PROPOSAL"),
      color: "#48B5E8",
    },
    {
      key: "SRS",
      label: "SRS Documents",
      value: sumByType("SRS"),
      color: "#279FD8",
    },
  ];

  return (
    <div className="space-y-4">
      <KpiGrid>
        <KpiCard
          label="Total Submissions"
          value={data?.totals.submissions ?? 0}
          icon={FileCheck2}
          tone="secondary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Total Reviews"
          value={totalReviews}
          icon={ClipboardCheck}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Approved"
          value={approved}
          icon={CheckCircle2}
          tone="primary"
          progress={approvalPct}
          hint={`${approvalPct}% approval rate`}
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
          title="Approval Outcomes"
          isLoading={isLoading}
          isEmpty={totalReviews === 0}
        >
          <DonutChart items={decisionItems} totalLabel="Reviews" />
        </ChartCard>

        <ChartCard
          title="Submissions by Stage"
          isLoading={isLoading}
          isEmpty={stageItems.every((i) => i.value === 0)}
        >
          <BarList items={stageItems} />
        </ChartCard>
      </div>
    </div>
  );
}
