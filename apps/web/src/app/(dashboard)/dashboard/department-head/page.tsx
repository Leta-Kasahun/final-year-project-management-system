import Link from "next/link";
import {
  ArrowRight,
  Award,
  CalendarDays,
  FileSpreadsheet,
  FolderKanban,
  ListChecks,
  NotebookPen,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/constants";
import { DepartmentOverviewReport } from "@/features/reporting";
import { DepartmentSupervisionSummary } from "@/features/advisor-supervision";

const sections = [
  {
    title: "Academic Cycles",
    description: "Create academic cycles and register students.",
    href: ROUTES.ACADEMIC_CYCLES,
    icon: CalendarDays,
  },
  {
    title: "Project Groups",
    description: "Create groups, manage members, and assign advisors.",
    href: ROUTES.ACADEMIC_GROUPS,
    icon: FolderKanban,
  },
  {
    title: "Student Provisioning",
    description: "Create student accounts and import student credentials.",
    href: ROUTES.PROVISIONING,
    icon: FileSpreadsheet,
  },
  {
    title: "Title Monitoring",
    description: "Monitor project title submission rounds and approvals across groups.",
    href: ROUTES.TITLE_MONITORING,
    icon: ListChecks,
  },
  {
    title: "Weekly Supervision",
    description: "Review advisor weekly reports, student evaluations, and missing submissions.",
    href: ROUTES.SUPERVISION,
    icon: NotebookPen,
  },
  {
    title: "Defense Monitoring",
    description: "Schedule final defenses and monitor Examiner Committee 30/30/20/20 grading progress.",
    href: ROUTES.DEFENSE_MONITORING,
    icon: Award,
  },
];

export default function DepartmentHeadDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Academic Administration</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage academic cycles, student registrations, and project groups.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {sections.map((section) => {
          const Icon = section.icon;

          return (
            <Card key={section.title} className="rounded-lg border-slate-200 shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-md bg-sky-50 p-3 text-sky-600">
                    <Icon className="size-5" />
                  </div>
                  <CardTitle className="text-base">{section.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-slate-500">{section.description}</p>
                <Link
                  href={section.href}
                  className="inline-flex items-center gap-2 text-sm font-medium text-sky-700 hover:underline"
                >
                  Open section <ArrowRight className="size-4" />
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <DepartmentSupervisionSummary />
      <DepartmentOverviewReport />
    </div>
  );
}