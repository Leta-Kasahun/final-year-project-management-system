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
        <h3 className="text-sm font-semibold text-text-primary">
          Examiner Marks Breakdown (30 / 30 / 20)
        </h3>
        <span className="text-xs tabular-nums text-text-secondary">
          {defense.submittedGradesCount} of {defense.memberCount} submitted &amp; locked
        </span>
      </div>

      <div className="border border-border-default bg-bg-surface">
        <Table className="min-w-[36rem]" aria-label="Examiner marks summary">
          <TableHeader>
            <TableRow className="border-border-default bg-secondary hover:bg-secondary">
              <TableHead className="font-semibold text-text-primary">
                Student
              </TableHead>
              <TableHead className="text-right font-semibold text-text-primary">
                Doc /{GRADE_MAXIMA.DOCUMENTATION}
              </TableHead>
              <TableHead className="text-right font-semibold text-text-primary">
                Impl /{GRADE_MAXIMA.IMPLEMENTATION}
              </TableHead>
              <TableHead className="text-right font-semibold text-text-primary">
                Prop /{GRADE_MAXIMA.PROPOSAL}
              </TableHead>
              <TableHead className="text-right font-semibold text-text-primary">
                Total /{TOTAL_DEFENSE_MARKS}
              </TableHead>
              <TableHead className="text-right font-semibold text-text-primary">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {defense.members.map((member) => {
              const row = gradeRows[member.studentProfileId];
              const previewTotal = row ? computePreviewTotal(row) : null;
              return (
                <TableRow
                  key={member.studentProfileId}
                  className="border-border-default"
                >
                  <TableCell>
                    <div className="font-medium text-text-primary">
                      {member.firstName} {member.lastName}
                    </div>
                    <div className="text-xs text-text-secondary">
                      {member.studentId ?? member.username}
                    </div>
                    {row?.comments ? (
                      <p className="mt-1 text-xs text-text-body">
                        <span className="font-medium">Remark:</span>{" "}
                        {row.comments}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums text-text-body">
                    {formatMark(row?.documentationMark)}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums text-text-body">
                    {formatMark(row?.implementationMark)}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums text-text-body">
                    {formatMark(row?.proposalMark)}
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold tabular-nums text-text-primary">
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
