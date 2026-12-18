"use client";

import { FileCheck2, LayoutDashboard } from "lucide-react";
import { DashboardTabs, type DashboardTabItem } from "@/shared/components";
import { StudentDeliverablesOverviewTab } from "./StudentDeliverablesOverviewTab";
import { StudentOverviewTab } from "./StudentOverviewTab";

const STUDENT_TABS: readonly DashboardTabItem[] = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    content: <StudentOverviewTab />,
  },
  {
    id: "deliverables",
    label: "Deliverables",
    icon: FileCheck2,
    content: <StudentDeliverablesOverviewTab />,
  },
];

export function StudentDashboardView() {
  return <DashboardTabs tabs={STUDENT_TABS} defaultTab="overview" />;
}
