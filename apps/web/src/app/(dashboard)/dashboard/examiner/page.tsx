import Link from "next/link";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/constants";
import { ComingSoonCard } from "@/shared/components";

export default function ExaminerDashboardPage() {
  return (
    <div className="space-y-6">
      <Card className="rounded-none border-border-default bg-bg-surface py-0 shadow-none">
        <CardHeader className="border-b border-border-default px-6 py-4">
          <CardTitle className="text-h4">Title Examination</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center border border-border-default bg-bg-active text-brand-primary">
              <ClipboardCheck className="size-5" />
            </div>
            <p className="text-sm font-medium text-text-primary">
              Review submitted three-title rounds, inspect PDF concept papers, and approve one title or reject all three.
            </p>
          </div>

          <Link
            href={ROUTES.EXAMINER_TITLES}
            className="inline-flex shrink-0 items-center gap-2 bg-brand-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-hover"
          >
            <span>Open Title Queue</span>
            <ArrowRight className="size-4" />
          </Link>
        </CardContent>
      </Card>

      <ComingSoonCard
        title="Final Defense & Grading"
        description="Final project defense examination and 30/30/20/20 grading are coming soon."
      />
    </div>
  );
}
