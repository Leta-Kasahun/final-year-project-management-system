import Link from "next/link";
import { ArrowRight, Award, FileText, FolderOpen, UserRoundCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/constants";

const STUDENT_SECTIONS = [
  {
    title: "My Group",
    description: "View your project group members, group leader, assigned advisor, and approved title.",
    href: ROUTES.MY_GROUPS,
    cta: "Open My Groups",
    icon: UserRoundCheck,
  },
  {
    title: "Project Titles",
    description: "Prepare your three-title draft, upload PDF concept papers, and track Examiner Committee decisions.",
    href: ROUTES.STUDENT_TITLES,
    cta: "Manage Titles",
    icon: FileText,
  },
  {
    title: "My Proposal",
    description: "Draft, submit, and revise your project proposal after your group title is approved.",
    href: ROUTES.PROPOSALS.MY_PROPOSAL,
    cta: "Open My Proposal",
    icon: FileText,
  },
  {
    title: "Project Workspace",
    description: "Submit your SRS document, manage document versions, and register your GitHub repository URL.",
    href: ROUTES.WORKSPACE.ROOT,
    cta: "Open Workspace",
    icon: FolderOpen,
  },
  {
    title: "My Results",
    description: "View your officially published final project marks, component breakdown, and total score.",
    href: ROUTES.RESULTS.STUDENT,
    cta: "View Results",
    icon: Award,
  },
] as const;

export default function StudentDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="border border-border-default bg-bg-surface p-4">
        <h1 className="text-h2">Student Workspace</h1>
        <p className="text-small">Access your group membership, project title submissions, and upcoming milestones.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {STUDENT_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <Card key={section.href} className="rounded-none border-border-default bg-bg-surface py-0 shadow-none">
              <CardHeader className="border-b border-border-default px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center border border-border-default bg-bg-active text-brand-primary">
                    <Icon className="size-5" />
                  </div>
                  <CardTitle className="text-h4">{section.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 p-6">
                <p className="text-small">{section.description}</p>
                <Link href={section.href} className="inline-flex items-center gap-2 bg-brand-primary px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover">
                  <span>{section.cta}</span>
                  <ArrowRight className="size-4" />
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
