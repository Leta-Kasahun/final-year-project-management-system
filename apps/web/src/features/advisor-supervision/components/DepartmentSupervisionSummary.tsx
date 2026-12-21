"use client";

import Link from "next/link";
import { ArrowRight, NotebookPen } from "lucide-react";
import { ROUTES } from "@/constants";
import { ErrorAlert, TableSkeleton } from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { useDepartmentOverview } from "../hooks";
import { ReportStatusBadge } from "./SupervisionBadges";

export function DepartmentSupervisionSummary() {
  const overviewQuery = useDepartmentOverview({});
  const overview = overviewQuery.data?.data;

  return (
    <section className="border border-[#E2E8F0] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center border border-[#E2E8F0] bg-[#EAF7FE] text-[#279FD8]">
            <NotebookPen className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              Weekly Supervision
            </h2>
            <p className="text-xs text-[#64748B]">
              Advisor reports and student evaluations
            </p>
          </div>
        </div>
        <Link
          href={ROUTES.SUPERVISION}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#279FD8] hover:underline"
        >
          Open supervision
          <ArrowRight className="size-4" />
        </Link>
      </div>

      {overviewQuery.isLoading ? (
        <div className="p-4">
          <TableSkeleton rows={2} />
        </div>
      ) : overviewQuery.error ? (
        <div className="p-4">
          <ErrorAlert
            error={overviewQuery.error}
            title="Unable to load weekly supervision summary"
          />
        </div>
      ) : overview ? (
        <div className="space-y-4 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            {[
              {
                label: "Awaiting Review",
                value: overview.stats.awaitingReview,
                className: "text-[#279FD8]",
              },
              {
                label: "Reviewed",
                value: overview.stats.reviewedReports,
                className: "text-[#3A5578]",
              },
              {
                label: "Missing Reports",
                value: overview.stats.missingReports,
                className: "text-[#3A5578]",
              },
              {
                label: "Concerning Groups",
                value: overview.stats.concerningGroups,
                className: "text-[#DC2626]",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
                  {item.label}
                </p>
                <p className={`mt-1 text-xl font-semibold ${item.className}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {overview.recentSubmissions.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Recent verified submissions
              </p>
              {overview.recentSubmissions.slice(0, 3).map((report) => (
                <div
                  key={report.id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-[#E2E8F0] p-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-[#0F172A]">
                      {report.groupName}
                    </span>
                    <ReportStatusBadge status={report.status} />
                    <span className="text-xs text-[#64748B]">
                      Week {report.reportingWeek} • {report.advisorName}
                    </span>
                  </div>
                  <span className="text-xs text-[#64748B]">
                    {report.submittedAt
                      ? formatDisplayDate(report.submittedAt)
                      : formatDisplayDate(report.updatedAt)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#64748B]">
              No weekly reports have been submitted yet.
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}
