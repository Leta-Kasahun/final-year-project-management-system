"use client";

import { FileCheck2, LayoutDashboard } from "lucide-react";
import { DashboardTabs, type DashboardTabItem } from "@/shared/components";
import { AdvisorDeliverablesOverviewTab } from "./AdvisorDeliverablesOverviewTab";
import { AdvisorOverviewTab } from "./AdvisorOverviewTab";

const ADVISOR_TABS: readonly DashboardTabItem[] = [
  {
    id: "overview",
    label: "Supervision Overview",
    icon: LayoutDashboard,
    content: <AdvisorOverviewTab />,
  },
  {
    id: "deliverables",
    label: "Deliverables",
    icon: FileCheck2,
    content: <AdvisorDeliverablesOverviewTab />,
  },
];

export function AdvisorDashboardView() {
  return <DashboardTabs tabs={ADVISOR_TABS} defaultTab="overview" />;
}
