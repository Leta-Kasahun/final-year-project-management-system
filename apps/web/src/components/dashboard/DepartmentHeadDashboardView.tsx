"use client";

import { FileCheck2, LayoutDashboard, NotebookPen } from "lucide-react";
import { DepartmentOverviewReport } from "@/features/reporting";
import { DashboardTabs, type DashboardTabItem } from "@/shared/components";
import { SubmissionsOverviewTab } from "./SubmissionsOverviewTab";
import { SupervisionOverviewTab } from "./SupervisionOverviewTab";

const DEPT_HEAD_TABS: readonly DashboardTabItem[] = [
  {
    id: "overview",
    label: "Department Overview",
    icon: LayoutDashboard,
    content: <DepartmentOverviewReport showFilters={false} />,
  },
  {
    id: "submissions",
    label: "Submissions & Approvals",
    icon: FileCheck2,
    content: <SubmissionsOverviewTab />,
  },
  {
    id: "supervision",
    label: "Supervision",
    icon: NotebookPen,
    content: <SupervisionOverviewTab />,
  },
];

export function DepartmentHeadDashboardView() {
  return <DashboardTabs tabs={DEPT_HEAD_TABS} defaultTab="overview" />;
}
