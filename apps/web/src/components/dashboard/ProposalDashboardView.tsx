"use client";

import { FileCheck2, LayoutDashboard } from "lucide-react";
import { DashboardTabs, type DashboardTabItem } from "@/shared/components";
import { ProposalOverviewTab } from "./ProposalOverviewTab";
import { SubmissionsOverviewTab } from "./SubmissionsOverviewTab";

const PROPOSAL_TABS: readonly DashboardTabItem[] = [
  {
    id: "overview",
    label: "Proposal Overview",
    icon: LayoutDashboard,
    content: <ProposalOverviewTab />,
  },
  {
    id: "approvals",
    label: "Approvals",
    icon: FileCheck2,
    content: <SubmissionsOverviewTab />,
  },
];

export function ProposalDashboardView() {
  return <DashboardTabs tabs={PROPOSAL_TABS} defaultTab="overview" />;
}
