"use client";

import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  XCircle,
} from "lucide-react";
import { useDefenses } from "@/features/final-defense-grading/hooks";
import { useTitleRounds } from "@/features/project-title-managment-examination/hooks";
import {
  BarList,
  ChartCard,
  DonutChart,
  KpiCard,
  KpiGrid,
  type DashboardSeriesItem,
} from "@/shared/components";

export function ExaminerTitleOverviewTab() {
  const roundsQuery = useTitleRounds({ page: 1, limit: 100 });
  const isLoading = roundsQuery.isLoading;
  const rounds = roundsQuery.data?.data ?? [];

  const approved = rounds.filter(
    (r) => r.status === "APPROVED_TITLE_SELECTED",
  ).length;
  const pending = rounds.filter(
    (r) => r.status === "SUBMITTED" || r.status === "UNDER_REVIEW",
  ).length;
  const rejected = rounds.filter((r) => r.status === "ALL_REJECTED").length;
  const approvalPct =
    rounds.length > 0 ? Math.round((approved / rounds.length) * 100) : 0;

  const items: DashboardSeriesItem[] = [
    { key: "approved", label: "Title Approved", value: approved, color: "#48B5E8" },
    { key: "pending", label: "Pending Review", value: pending, color: "#3A5578" },
    { key: "rejected", label: "All Rejected", value: rejected, color: "#DC2626" },
  ];

  return (
    <div className="space-y-4">
      <KpiGrid>
        <KpiCard
          label="Total Rounds"
          value={rounds.length}
          icon={ClipboardCheck}
          tone="secondary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Pending Review"
          value={pending}
          icon={Clock}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Approved Titles"
          value={approved}
          icon={CheckCircle2}
          tone="primary"
          progress={approvalPct}
          hint={`${approvalPct}% approval rate`}
          isLoading={isLoading}
        />
        <KpiCard
          label="All Rejected"
          value={rejected}
          icon={XCircle}
          tone={rejected > 0 ? "danger" : "neutral"}
          isLoading={isLoading}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="Title Round Status"
          isLoading={isLoading}
          isEmpty={rounds.length === 0}
        >
          <DonutChart items={items} totalLabel="Rounds" />
        </ChartCard>

        <ChartCard
          title="Decision Breakdown"
          isLoading={isLoading}
          isEmpty={rounds.length === 0}
        >
          <BarList items={items} />
        </ChartCard>
      </div>
    </div>
  );
}

export function ExaminerDefenseOverviewTab() {
  const defensesQuery = useDefenses({ page: 1, limit: 100 });
  const isLoading = defensesQuery.isLoading;
  const defenses = defensesQuery.data?.data ?? [];

  const scheduled = defenses.filter((d) => d.status === "SCHEDULED").length;
  const inProgress = defenses.filter((d) => d.status === "IN_PROGRESS").length;
  const completed = defenses.filter((d) => d.status === "COMPLETED").length;
  const completedPct =
    defenses.length > 0 ? Math.round((completed / defenses.length) * 100) : 0;

  const items: DashboardSeriesItem[] = [
    { key: "completed", label: "Completed", value: completed, color: "#48B5E8" },
    { key: "inProgress", label: "In Progress", value: inProgress, color: "#279FD8" },
    { key: "scheduled", label: "Scheduled", value: scheduled, color: "#3A5578" },
  ];

  return (
    <div className="space-y-4">
      <KpiGrid>
        <KpiCard
          label="Total Defenses"
          value={defenses.length}
          icon={Award}
          tone="secondary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Scheduled"
          value={scheduled}
          icon={Clock}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="In Progress"
          value={inProgress}
          icon={ClipboardCheck}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="Completed"
          value={completed}
          icon={CheckCircle2}
          tone="primary"
          progress={completedPct}
          hint={`${completedPct}% completed`}
          isLoading={isLoading}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="Defense Status"
          isLoading={isLoading}
          isEmpty={defenses.length === 0}
        >
          <DonutChart items={items} totalLabel="Defenses" />
        </ChartCard>

        <ChartCard
          title="Grading Progress"
          isLoading={isLoading}
          isEmpty={defenses.length === 0}
        >
          <BarList items={items} />
        </ChartCard>
      </div>
    </div>
  );
}
