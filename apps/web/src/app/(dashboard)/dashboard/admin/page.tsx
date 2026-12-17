import Link from "next/link";
import { ArrowRight, LayoutDashboard, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/constants";
import { ComingSoonCard } from "@/shared/components";

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <Card className="rounded-none border-[#E2E8F0] bg-white py-0 ring-0 shadow-sm">
        <CardHeader className="border-b border-[#E2E8F0] px-6 py-4">
          <CardTitle className="text-lg font-semibold text-[#0F172A]">
            User Management
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center border border-[#E2E8F0] bg-[#EAF7FE] text-[#48B5E8]">
              <Users className="size-5" />
            </div>
            <p className="text-sm font-medium text-[#0F172A]">
              Manage system accounts, roles, activation status, and password resets.
            </p>
          </div>

          <Link
            href={ROUTES.USERS}
            className="inline-flex shrink-0 items-center gap-2 bg-[#48B5E8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#279FD8] transition-colors"
          >
            <span>Open Users</span>
            <ArrowRight className="size-4" />
          </Link>
        </CardContent>
      </Card>

      <Card className="rounded-none border-[#E2E8F0] bg-white py-0 ring-0 shadow-sm">
        <CardHeader className="border-b border-[#E2E8F0] px-6 py-4">
          <CardTitle className="text-lg font-semibold text-[#0F172A]">
            Reporting & Dashboards
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center border border-[#E2E8F0] bg-[#EAF7FE] text-[#48B5E8]">
              <LayoutDashboard className="size-5" />
            </div>
            <p className="text-sm font-medium text-[#0F172A]">
              View department, student, advisor, and submission reports.
            </p>
          </div>
          <Link
            href={ROUTES.REPORTING.DEPARTMENT_OVERVIEW}
            className="inline-flex shrink-0 items-center gap-2 bg-[#48B5E8] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#279FD8]"
          >
            <span>Open Reports</span>
            <ArrowRight className="size-4" />
          </Link>
        </CardContent>
      </Card>

      <ComingSoonCard
        title="Audit Logs & System Settings"
        description="System audit history and global configuration are coming soon."
      />
    </div>
  );
}
