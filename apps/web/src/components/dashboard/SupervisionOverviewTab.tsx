"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  NotebookPen,
} from "lucide-react";
import { useDepartmentOverview } from "@/features/advisor-supervision/hooks";
import {
  BarList,
  ChartCard,
  DonutChart,
  KpiCard,
  KpiGrid,
  type DashboardSeriesItem,
} from "@/shared/components";

export function SupervisionOverviewTab() {
  const overviewQuery = useDepartmentOverview({});
  const stats = overviewQuery.data?.data?.stats;
  const isLoading = overviewQuery.isLoading;

  const awaiting = stats?.awaitingReview ?? 0;
  const reviewed = stats?.reviewedReports ?? 0;
  const missing = stats?.missingReports ?? 0;
  const concerning = stats?.concerningGroups ?? 0;
  const totalReports = awaiting + reviewed;
  const reviewedPct =
    totalReports > 0 ? Math.round((reviewed / totalReports) * 100) : 0;

  const reportItems: DashboardSeriesItem[] = [
    { key: "reviewed", label: "Reviewed", value: reviewed, color: "#48B5E8" },
    {
      key: "awaiting",
      label: "Awaiting Review",
      value: awaiting,
      color: "#3A5578",
    },
    { key: "missing", label: "Missing", value: missing, color: "#94A3B8" },
  ];

  const healthItems: DashboardSeriesItem[] = [
    { key: "reviewed", label: "Reviewed Reports", value: reviewed, color: "#48B5E8" },
    { key: "missing", label: "Missing Reports", value: missing, color: "#3A5578" },
    {
      key: "concerning",
      label: "Concerning Groups",
      value: concerning,
      color: "#DC2626",
    },
  ];

  return (
    <div className="space-y-4">
      <KpiGrid>
        <KpiCard
          label="Awaiting Review"
          value={awaiting}
          icon={Clock}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Reviewed Reports"
          value={reviewed}
          icon={CheckCircle2}
          tone="primary"
          progress={reviewedPct}
          hint={`${reviewedPct}% reviewed`}
          isLoading={isLoading}
        />
        <KpiCard
          label="Missing Reports"
          value={missing}
          icon={NotebookPen}
          tone="secondary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Concerning Groups"
          value={concerning}
          icon={AlertTriangle}
          tone={concerning > 0 ? "danger" : "neutral"}
          isLoading={isLoading}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="Weekly Report Status"
          isLoading={isLoading}
          isEmpty={reportItems.every((i) => i.value === 0)}
        >
          <DonutChart items={reportItems} totalLabel="Reports" />
        </ChartCard>

        <ChartCard
          title="Supervision Attention"
          isLoading={isLoading}
          isEmpty={healthItems.every((i) => i.value === 0)}
        >
          <BarList items={healthItems} />
        </ChartCard>
      </div>
    </div>
  );
}
