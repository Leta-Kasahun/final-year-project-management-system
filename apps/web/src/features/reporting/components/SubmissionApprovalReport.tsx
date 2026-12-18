"use client";

import { useState } from "react";
import { FileCheck2, ClipboardCheck } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportExportButtons } from "./ReportExportButtons";
import { ReportMetricCard } from "./ReportMetricCard";
import { ReportPanel } from "./ReportPanel";
import { ReportStatusBreakdown } from "./ReportStatusBreakdown";
import { useSubmissionApprovalStats } from "../hooks/use-reporting";
import type { ReportingFilters } from "../types/reporting.types";

export function SubmissionApprovalReport() {
  const [filters, setFilters] = useState<ReportingFilters>({});
  const report = useSubmissionApprovalStats(filters);
  const data = report.data;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          Submissions & Approvals
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Submission statuses and approval outcomes from proposal, title, and
          SRS workflows.
        </p>
      </div>
      <ReportFilterBar
        filters={filters}
        onChange={setFilters}
        actions={
          <ReportExportButtons
            report="submissions-and-approvals"
            filters={filters}
          />
        }
      />
      <ReportPanel isLoading={report.isLoading} error={report.error}>
        {data ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ReportMetricCard
                label="Submissions"
                value={data.totals.submissions}
                icon={FileCheck2}
              />
              <ReportMetricCard
                label="Approval outcomes"
                value={data.totals.reviews}
                icon={ClipboardCheck}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className="border border-[#E2E8F0] bg-white">
                <h2 className="border-b border-[#E2E8F0] px-4 py-3 text-base font-semibold text-[#0F172A]">
                  Submissions by type and status
                </h2>
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
                      <TableHead className="font-semibold text-[#0F172A]">
                        Type
                      </TableHead>
                      <TableHead className="font-semibold text-[#0F172A]">
                        Status
                      </TableHead>
                      <TableHead className="text-right font-semibold text-[#0F172A]">
                        Count
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.submissionsByTypeAndStatus
                      .filter((row) => row.count > 0)
                      .map((row) => (
                        <TableRow
                          key={`${row.type}-${row.status}`}
                          className="border-[#E2E8F0]"
                        >
                          <TableCell className="text-[#334155]">
                            {row.type.replaceAll("_", " ")}
                          </TableCell>
                          <TableCell className="text-[#334155]">
                            {row.status.replaceAll("_", " ")}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-[#0F172A]">
                            {row.count}
                          </TableCell>
                        </TableRow>
                      ))}
                    {data.totals.submissions === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={3}
                          className="py-8 text-center text-sm text-[#64748B]"
                        >
                          No submissions found.
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </TableBody>
                </Table>
              </section>
              <ReportStatusBreakdown
                title="Approval outcomes"
                counts={{ ...data.approvalsByDecision }}
              />
            </div>
          </div>
        ) : null}
      </ReportPanel>
    </div>
  );
}
