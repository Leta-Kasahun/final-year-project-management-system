"use client";

import {
  CheckCircle2,
  FileCheck2,
  FileText,
  FolderOpen,
  GitBranch,
  UserRoundCheck,
} from "lucide-react";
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

const LABEL_MAP: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Pending Review",
  PENDING_REVIEW: "Pending Review",
  UNDER_REVIEW: "Rejected",
  APPROVED: "Approved",
  APPROVED_TITLE_SELECTED: "Approved",
  REVISION_REQUESTED: "Revision Requested",
  ALL_REJECTED: "All Rejected",
  REJECTED: "Rejected",
};

function formatLabel(status?: string | null, fallback = "Not Started"): string {
  if (!status) return fallback;
  return LABEL_MAP[status] ?? status.replaceAll("_", " ");
}

export function StudentOverviewTab() {
  const titlesQuery = useMyGroupTitles();
  const proposalsQuery = useProposals();
  const workspaceQuery = useMyWorkspace();

  const isLoading =
    titlesQuery.isLoading ||
    proposalsQuery.isLoading ||
    workspaceQuery.isLoading;

  const titleData = titlesQuery.data;
  const latestProposal = proposalsQuery.data?.data?.[0] ?? null;
  const workspace = workspaceQuery.data;
  const srsDoc = workspace?.documents.find((d) => d.type === "SRS") ?? null;

  const hasTitleApproved = Boolean(titleData?.approvedTitle);
  const hasProposalApproved = latestProposal?.status === "APPROVED";
  const hasSrsSubmitted = Boolean(srsDoc && srsDoc.status !== "DRAFT");
  const hasRepoLinked = Boolean(workspace?.repositoryReference);

  const completedSteps = [
    hasTitleApproved,
    hasProposalApproved,
    hasSrsSubmitted,
    hasRepoLinked,
  ].filter(Boolean).length;

  const milestoneItems: DashboardSeriesItem[] = [
    {
      key: "title",
      label: "Title Approved",
      value: hasTitleApproved ? 1 : 0,
      color: "#48B5E8",
    },
    {
      key: "proposal",
      label: "Proposal Approved",
      value: hasProposalApproved ? 1 : 0,
      color: "#3A5578",
    },
    {
      key: "srs",
      label: "SRS Submitted",
      value: hasSrsSubmitted ? 1 : 0,
      color: "#279FD8",
    },
    {
      key: "repo",
      label: "GitHub Linked",
      value: hasRepoLinked ? 1 : 0,
      color: "#64748B",
    },
  ];

  const statusCounts: DashboardSeriesItem[] = [
    {
      key: "completed",
      label: "Completed",
      value: completedSteps,
      color: "#48B5E8",
    },
    {
      key: "remaining",
      label: "Remaining",
      value: 4 - completedSteps,
      color: "#E2E8F0",
    },
  ];

  return (
    <div className="space-y-4">
      <KpiGrid>
        <KpiCard
          label="Project Group"
          value={titleData?.group?.name ?? "Unassigned"}
          icon={UserRoundCheck}
          tone="secondary"
          hint={
            titleData?.group
              ? titleData.isLeader
                ? "Group Leader"
                : "Group Member"
              : "No active group"
          }
          isLoading={isLoading}
        />
        <KpiCard
          label="Project Title"
          value={
            titleData?.approvedTitle
              ? "Approved"
              : formatLabel(titleData?.activeRound?.status)
          }
          icon={FileText}
          tone="primary"
          hint={titleData?.approvedTitle?.title ?? "No approved title yet"}
          isLoading={isLoading}
        />
        <KpiCard
          label="Proposal"
          value={formatLabel(latestProposal?.status, "Not Submitted")}
          icon={FileCheck2}
          tone="primary"
          hint={
            latestProposal?.currentVersion
              ? `Version v${latestProposal.currentVersion.versionNumber}`
              : "No proposal uploaded"
          }
          isLoading={isLoading}
        />
        <KpiCard
          label="Workspace"
          value={formatLabel(srsDoc?.status, "Not Submitted")}
          icon={FolderOpen}
          tone="secondary"
          progress={Math.round((completedSteps / 4) * 100)}
          hint={
            <span className="inline-flex items-center gap-1">
              <GitBranch className="size-3" />
              {hasRepoLinked ? "GitHub Linked" : "No GitHub Link"}
            </span>
          }
          isLoading={isLoading}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="Milestone Completion" isLoading={isLoading}>
          <DonutChart items={statusCounts} totalLabel="Milestones" />
        </ChartCard>

        <ChartCard title="Workflow Checklist" isLoading={isLoading}>
          <BarList items={milestoneItems} />
        </ChartCard>
      </div>

      {hasTitleApproved && titleData?.approvedTitle ? (
        <div className="flex items-center gap-2 border border-[#E2E8F0] bg-white px-4 py-3 text-sm">
          <CheckCircle2 className="size-4 shrink-0 text-[#3A5578]" />
          <span className="font-medium text-[#0F172A]">
            {titleData.approvedTitle.title}
          </span>
        </div>
      ) : null}
    </div>
  );
}
