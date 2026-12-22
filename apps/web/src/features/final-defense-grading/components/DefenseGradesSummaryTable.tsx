"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DefenseDetailItem } from "../types";
import {
  GRADE_MAXIMA,
  TOTAL_DEFENSE_MARKS,
  computePreviewTotal,
  type StudentGradeFormRow,
} from "../utils";
import { DefenseStatusBadge } from "./DefenseStatusBadge";

interface DefenseGradesSummaryTableProps {
  defense: DefenseDetailItem;
  gradeRows: Record<string, StudentGradeFormRow>;
}

function formatMark(value: string | undefined): string {
  return value && value.trim() !== "" ? value : "—";
}

export function DefenseGradesSummaryTable({
  defense,
  gradeRows,
}: DefenseGradesSummaryTableProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
          Examiner Marks Breakdown (30 / 30 / 20)
        </h3>
        <span className="text-xs tabular-nums text-[#64748B]">
          {defense.submittedGradesCount} of {defense.memberCount} submitted &amp; locked
        </span>
      </div>

      <div className="border border-[#E2E8F0] bg-white">
        <Table className="min-w-[36rem]" aria-label="Examiner marks summary">
          <TableHeader>
            <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
              <TableHead className="font-semibold text-[#0F172A]">
                Student
              </TableHead>
              <TableHead className="font-semibold text-[#0F172A]">
                Student ID
              </TableHead>
              <TableHead className="text-right font-semibold text-[#0F172A]">
                Doc /{GRADE_MAXIMA.DOCUMENTATION}
              </TableHead>
              <TableHead className="text-right font-semibold text-[#0F172A]">
                Impl /{GRADE_MAXIMA.IMPLEMENTATION}
              </TableHead>
              <TableHead className="text-right font-semibold text-[#0F172A]">
                Prop /{GRADE_MAXIMA.PROPOSAL}
              </TableHead>
              <TableHead className="text-right font-semibold text-[#0F172A]">
                Total /{TOTAL_DEFENSE_MARKS}
              </TableHead>
              <TableHead className="text-right font-semibold text-[#0F172A]">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {defense.members.map((member) => {
              const row = gradeRows[member.studentProfileId];
              const previewTotal = row ? computePreviewTotal(row) : null;
              const studentName = `${member.firstName} ${member.lastName}`;
              return (
                <TableRow
                  key={member.studentProfileId}
                  className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                >
                  <TableCell className="font-medium text-[#0F172A]">
                    <div className="max-w-[11rem] truncate" title={studentName}>
                      {studentName}
                    </div>
                    {row?.comments ? (
                      <p
                        className="mt-0.5 max-w-[11rem] truncate text-xs font-normal text-[#64748B]"
                        title={row.comments}
                      >
                        {row.comments}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-[#334155]">
                    {member.studentId ?? member.username}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums text-[#334155]">
                    {formatMark(row?.documentationMark)}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums text-[#334155]">
                    {formatMark(row?.implementationMark)}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums text-[#334155]">
                    {formatMark(row?.proposalMark)}
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold tabular-nums text-[#0F172A]">
                    {previewTotal !== null ? previewTotal : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <DefenseStatusBadge
                      kind="grade"
                      status={row?.status ?? "DRAFT"}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
