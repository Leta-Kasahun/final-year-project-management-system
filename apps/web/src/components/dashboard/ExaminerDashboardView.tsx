"use client";

import { Award, ClipboardCheck } from "lucide-react";
import { DashboardTabs, type DashboardTabItem } from "@/shared/components";
import {
  ExaminerDefenseOverviewTab,
  ExaminerTitleOverviewTab,
} from "./ExaminerOverviewTab";

const EXAMINER_TABS: readonly DashboardTabItem[] = [
  {
    id: "titles",
    label: "Title Examination",
    icon: ClipboardCheck,
    content: <ExaminerTitleOverviewTab />,
  },
  {
    id: "defense",
    label: "Final Defense",
    icon: Award,
    content: <ExaminerDefenseOverviewTab />,
  },
];

export function ExaminerDashboardView() {
  return <DashboardTabs tabs={EXAMINER_TABS} defaultTab="titles" />;
}
