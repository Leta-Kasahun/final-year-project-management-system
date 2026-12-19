"use client";

import { FileCheck2, LayoutDashboard, NotebookPen } from "lucide-react";
import { DepartmentOverviewReport } from "@/features/reporting";
import { DashboardTabs, type DashboardTabItem } from "@/shared/components";
import { SubmissionsOverviewTab } from "./SubmissionsOverviewTab";
import { SupervisionOverviewTab } from "./SupervisionOverviewTab";

const ADMIN_TABS: readonly DashboardTabItem[] = [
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

export function AdminDashboardView() {
  return <DashboardTabs tabs={ADMIN_TABS} defaultTab="overview" />;
}
