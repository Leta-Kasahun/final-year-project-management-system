import Link from "next/link";
import { ArrowRight, FileSpreadsheet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/constants";
import { ComingSoonCard } from "@/shared/components";

export default function DepartmentHeadDashboardPage() {
  return (
    <div className="space-y-6">
      <Card className="rounded-none border-[#E2E8F0] bg-white py-0 ring-0 shadow-sm">
        <CardHeader className="border-b border-[#E2E8F0] px-6 py-4">
          <CardTitle className="text-lg font-semibold text-[#0F172A]">
            Student Provisioning
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center border border-[#E2E8F0] bg-[#EAF7FE] text-[#48B5E8]">
              <FileSpreadsheet className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#0F172A]">
                Register Students & Bulk Import Credentials
              </p>
              <p className="text-sm text-[#64748B]">
                Create student accounts individually or import via Excel to download generated usernames and temporary passwords.
              </p>
            </div>
          </div>

          <Link
            href={ROUTES.PROVISIONING}
            className="inline-flex shrink-0 items-center gap-2 bg-[#48B5E8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#279FD8] transition-colors"
          >
            <span>Open Provisioning</span>
            <ArrowRight className="size-4" />
          </Link>
        </CardContent>
      </Card>

      <ComingSoonCard
        title="Department Overview"
        description="Project groups, advisor assignments, and weekly advisor reports are coming soon."
      />
    </div>
  );
}
