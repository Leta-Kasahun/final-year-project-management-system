"use client";

import { FileCheck2, FileText, FolderOpen, GitBranch } from "lucide-react";
import { useMyGroupTitles } from "@/features/project-title-managment-examination";
import { useMyWorkspace } from "@/features/project-workspace/hooks";
import { useProposals } from "@/features/proposal-management/hooks";
import {
  BarList,
  ChartCard,
  DonutChart,
  KpiCard,
  KpiGrid,
  type DashboardSeriesItem,
} from "@/shared/components";

export function StudentDeliverablesOverviewTab() {
  const titlesQuery = useMyGroupTitles();
  const proposalsQuery = useProposals();
  const workspaceQuery = useMyWorkspace();

  const isLoading =
    titlesQuery.isLoading ||
    proposalsQuery.isLoading ||
    workspaceQuery.isLoading;

  const titleRoundsCount = titlesQuery.data?.rounds.length ?? 0;
  const proposalVersionsCount =
    proposalsQuery.data?.data?.[0]?.currentVersion?.versionNumber ?? 0;
  const srsDoc =
    workspaceQuery.data?.documents.find((d) => d.type === "SRS") ?? null;
  const srsVersionsCount = srsDoc?.versions.length ?? 0;
  const hasRepo = Boolean(workspaceQuery.data?.repositoryReference);

  const volumeItems: DashboardSeriesItem[] = [
    { key: "titles", label: "Title Rounds", value: titleRoundsCount, color: "#3A5578" },
    {
      key: "proposals",
      label: "Proposal Versions",
      value: proposalVersionsCount,
      color: "#48B5E8",
    },
    { key: "srs", label: "SRS Versions", value: srsVersionsCount, color: "#279FD8" },
  ];

  const readinessItems: DashboardSeriesItem[] = [
    {
      key: "title",
      label: "Title Approved",
      value: titlesQuery.data?.approvedTitle ? 1 : 0,
      color: "#48B5E8",
    },
    {
      key: "proposal",
      label: "Proposal Approved",
      value: proposalsQuery.data?.data?.[0]?.status === "APPROVED" ? 1 : 0,
      color: "#3A5578",
    },
    {
      key: "srs",
      label: "SRS Approved",
      value: srsDoc?.status === "APPROVED" ? 1 : 0,
      color: "#279FD8",
    },
  ];

  return (
    <div className="space-y-4">
      <KpiGrid>
        <KpiCard
          label="Title Rounds"
          value={titleRoundsCount}
          icon={FileText}
          tone="secondary"
          hint={titlesQuery.data?.approvedTitle ? "Approved" : "In progress"}
          isLoading={isLoading}
        />
        <KpiCard
          label="Proposal Versions"
          value={proposalVersionsCount}
          icon={FileCheck2}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="SRS Versions"
          value={srsVersionsCount}
          icon={FolderOpen}
          tone="primary"
          isLoading={isLoading}
        />
        <KpiCard
          label="GitHub Link"
          value={hasRepo ? "Linked" : "Pending"}
          icon={GitBranch}
          tone="neutral"
          isLoading={isLoading}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="Submission Versions"
          isLoading={isLoading}
          isEmpty={volumeItems.every((i) => i.value === 0)}
        >
          <DonutChart items={volumeItems} totalLabel="Items" />
        </ChartCard>

        <ChartCard title="Approval Readiness" isLoading={isLoading}>
          <BarList items={readinessItems} />
        </ChartCard>
      </div>
    </div>
  );
}
