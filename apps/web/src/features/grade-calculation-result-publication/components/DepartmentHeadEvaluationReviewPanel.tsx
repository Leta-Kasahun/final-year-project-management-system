"use client";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import {
  ADVISOR_EVALUATION_CP6,
  ADVISOR_EVALUATION_CRITERIA,
  ADVISOR_EVALUATION_TOTAL_MAX,
} from "../constants/advisor-evaluation.constants";
import type {
  AdvisorEvaluationDetailDto,
  AdvisorEvaluationHistoryEntryDto,
} from "../types/advisor-evaluation.types";
import { formatResultTimestamp } from "../utils/result-display";
import { AdvisorEvaluationHistory } from "./AdvisorEvaluationHistory";
import { AdvisorEvaluationStatusBadge } from "./AdvisorEvaluationStatusBadge";

interface DepartmentHeadEvaluationReviewPanelProps {
  detail: AdvisorEvaluationDetailDto;
  historyItems: AdvisorEvaluationHistoryEntryDto[];
  isHistoryLoading?: boolean;
  historyError?: unknown;
  errorMessage: string | null;
  feedbackMessage: string | null;
  isApproving: boolean;
  isReturning: boolean;
  onApprove: () => void;
  onOpenReturn: () => void;
}

export function DepartmentHeadEvaluationReviewPanel({
  detail,
  historyItems,
  isHistoryLoading = false,
  historyError,
  errorMessage,
  feedbackMessage,
  isApproving,
  isReturning,
  onApprove,
  onOpenReturn,
}: DepartmentHeadEvaluationReviewPanelProps) {
  const busy = isApproving || isReturning;

  return (
    <div className="space-y-5 border border-border-default bg-bg-surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-default pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-text-primary">{detail.groupName}</h2>
          <p className="text-xs text-text-secondary">
            Advisor: {detail.advisorName} · Cycle: {detail.academicCycleName} · Version v{detail.version}
          </p>
        </div>
        <AdvisorEvaluationStatusBadge status={detail.status} />
      </div>

      <dl className="grid grid-cols-2 gap-3 border border-border-default bg-bg-main p-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-text-secondary">
            {ADVISOR_EVALUATION_CP6.label} · {ADVISOR_EVALUATION_CP6.name}
          </dt>
          <dd className="font-semibold tabular-nums text-text-primary">
            {detail.cp6Mark !== null ? `${detail.cp6Mark}/${ADVISOR_EVALUATION_CP6.max}` : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-secondary">Submitted</dt>
          <dd className="font-medium text-text-primary">
            {detail.submittedAt ? formatResultTimestamp(detail.submittedAt) : "Not yet submitted"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-secondary">Approved Version</dt>
          <dd className="font-medium text-text-primary">
            {detail.approvedVersion !== null ? `v${detail.approvedVersion}` : "Pending approval"}
          </dd>
        </div>
      </dl>

      {errorMessage && <ErrorAlert title="Review action failed" error={errorMessage} />}

      {feedbackMessage && (
        <p role="status" className="border border-brand-primary bg-bg-active p-3 text-sm text-text-primary">
          {feedbackMessage}
        </p>
      )}

      {detail.status === "RETURNED" && detail.returnReason && (
        <div className="border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          <strong>Return reason:</strong> {detail.returnReason}
        </div>
      )}

      <Table
        className="min-w-[38rem]"
        aria-label="Submitted advisor evaluation breakdown"
        containerProps={{
          role: "region",
          "aria-label": "Scrollable evaluation review table",
          tabIndex: 0,
          className: "border border-border-default focus-visible:outline-2 focus-visible:outline-ring",
        }}
      >
        <TableHeader className="bg-bg-main">
          <TableRow>
            <TableHead scope="col" className="pl-3">Student</TableHead>
            {ADVISOR_EVALUATION_CRITERIA.map((criterion) => (
              <TableHead key={criterion.key} scope="col" className="w-20 text-right align-bottom">
                <div className="leading-tight">
                  {criterion.label}
                  <span className="ml-0.5 text-[11px] font-normal text-text-secondary">/{criterion.max}</span>
                </div>
                <div className="truncate text-[11px] font-normal text-text-secondary" title={criterion.name}>
                  {criterion.name}
                </div>
              </TableHead>
            ))}
            <TableHead scope="col" className="w-24 pr-3 text-right align-bottom">
              <div className="leading-tight">
                Individual
                <span className="ml-0.5 text-[11px] font-normal text-text-secondary">/{ADVISOR_EVALUATION_TOTAL_MAX}</span>
              </div>
              <div className="text-[11px] font-normal text-text-secondary">Incl. {ADVISOR_EVALUATION_CP6.label}</div>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {detail.students.map((student) => (
            <TableRow key={student.studentId}>
              <TableCell className="pl-3 font-medium text-text-primary whitespace-normal">
                <div>{student.studentName}</div>
                {student.universityStudentId && (
                  <div className="text-xs font-normal text-text-secondary">
                    {student.universityStudentId}
                  </div>
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">{student.cp1Mark ?? "—"}</TableCell>
              <TableCell className="text-right tabular-nums">{student.cp2Mark ?? "—"}</TableCell>
              <TableCell className="text-right tabular-nums">{student.cp3Mark ?? "—"}</TableCell>
              <TableCell className="text-right tabular-nums">{student.cp4Mark ?? "—"}</TableCell>
              <TableCell className="text-right tabular-nums">{student.cp5Mark ?? "—"}</TableCell>
              <TableCell className="pr-3 text-right font-semibold tabular-nums text-text-primary">
                {student.advisorEvaluationMark ?? "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {(detail.canReturn || detail.canApprove) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
          <p className="text-xs text-text-secondary">
            Reviewing version v{detail.version}. Approval locks this evaluation for final grade calculation.
          </p>
          <div className="flex flex-wrap gap-3">
            {detail.canReturn && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={onOpenReturn}
                className="rounded-none border-destructive text-destructive hover:bg-destructive/10"
              >
                Return for Correction
              </Button>
            )}
            {detail.canApprove && (
              <LoadingButton
                type="button"
                isLoading={isApproving}
                loadingText="Approving…"
                disabled={busy}
                onClick={onApprove}
                className="rounded-none bg-brand-primary text-primary-foreground hover:bg-brand-hover"
              >
                Approve Evaluation
              </LoadingButton>
            )}
          </div>
        </div>
      )}

      <AdvisorEvaluationHistory
        items={historyItems}
        isLoading={isHistoryLoading}
        error={historyError}
        variant="inline"
      />
    </div>
  );
}
