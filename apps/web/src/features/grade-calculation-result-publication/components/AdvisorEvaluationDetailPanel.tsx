"use client";

import type React from "react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import {
  ADVISOR_EVALUATION_CP6,
  ADVISOR_EVALUATION_CRITERIA,
  ADVISOR_EVALUATION_TOTAL_MAX,
  computeAdvisorEvaluationTotal,
} from "../constants/advisor-evaluation.constants";
import type { AdvisorEvaluationDetailDto } from "../types/advisor-evaluation.types";
import type {
  EvaluationInputErrors,
  StudentCriteriaOverrides,
  StudentCriterionInputs,
} from "../utils/advisor-evaluation-state";
import { AdvisorEvaluationStatusBadge } from "./AdvisorEvaluationStatusBadge";

interface AdvisorEvaluationDetailPanelProps {
  detail: AdvisorEvaluationDetailDto;
  cp6Input: string;
  setCp6Input: (value: string) => void;
  studentInputs: Record<string, StudentCriterionInputs>;
  setStudentInputs: React.Dispatch<React.SetStateAction<StudentCriteriaOverrides>>;
  validation: EvaluationInputErrors;
  hasUnsavedChanges: boolean;
  onSaveDraft: () => void;
  onOpenSubmit: () => void;
  isSaving: boolean;
  isSubmitting: boolean;
  feedbackMessage: string | null;
  errorMessage: string | null;
}

export function AdvisorEvaluationDetailPanel({
  detail,
  cp6Input,
  setCp6Input,
  studentInputs,
  setStudentInputs,
  validation,
  hasUnsavedChanges,
  onSaveDraft,
  onOpenSubmit,
  isSaving,
  isSubmitting,
  feedbackMessage,
  errorMessage,
}: AdvisorEvaluationDetailPanelProps) {
  const readOnly = !detail.canEdit;
  const busy = isSaving || isSubmitting;

  return (
    <div className="space-y-5 border border-border-default bg-bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-default pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-text-primary">{detail.groupName}</h2>
            {hasUnsavedChanges && !readOnly && (
              <span className="border border-brand-primary/40 bg-bg-active px-2 py-0.5 text-xs font-medium text-brand-hover">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="text-xs text-text-secondary">
            Academic Cycle: {detail.academicCycleName} · Version v{detail.version}
          </p>
        </div>
        <AdvisorEvaluationStatusBadge status={detail.status} />
      </div>

      {detail.status === "RETURNED" && detail.returnReason && (
        <div
          role="alert"
          className="border border-destructive bg-destructive/10 p-3 text-sm text-destructive"
        >
          <strong>Returned for Correction:</strong> {detail.returnReason}
        </div>
      )}

      {errorMessage && <ErrorAlert title="Evaluation update failed" error={errorMessage} />}

      {feedbackMessage && (
        <p
          role="status"
          className="border border-brand-primary bg-bg-active p-3 text-sm text-text-primary"
        >
          {feedbackMessage}
        </p>
      )}

      <div className="border border-border-default bg-bg-main p-4">
        <FormField
          label={`${ADVISOR_EVALUATION_CP6.label} — ${ADVISOR_EVALUATION_CP6.name} (Shared Team Score, Max ${ADVISOR_EVALUATION_CP6.max})`}
          htmlFor={`advisor-cp6-${detail.groupId}`}
          error={validation.cp6}
          hint="Applies equally to every student in this group. Accepts up to 2 decimal places."
        >
          <Input
            id={`advisor-cp6-${detail.groupId}`}
            type="number"
            step="0.01"
            min="0"
            max={ADVISOR_EVALUATION_CP6.max}
            disabled={readOnly || busy}
            aria-invalid={Boolean(validation.cp6)}
            value={cp6Input}
            onChange={(event) => setCp6Input(event.target.value)}
            className="w-40 rounded-none border-border-default bg-bg-surface"
          />
        </FormField>
      </div>

      <Table
        className="min-w-[44rem]"
        aria-label="Student evaluation criteria marks"
        containerProps={{
          role: "region",
          "aria-label": "Scrollable advisor evaluation table",
          tabIndex: 0,
          className: "border border-border-default focus-visible:outline-2 focus-visible:outline-ring",
        }}
      >
        <TableHeader className="bg-bg-main">
          <TableRow>
            <TableHead scope="col" className="pl-3">Student</TableHead>
            {ADVISOR_EVALUATION_CRITERIA.map((criterion) => (
              <TableHead key={criterion.key} scope="col" className="w-24 align-bottom">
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
                Total
                <span className="ml-0.5 text-[11px] font-normal text-text-secondary">/{ADVISOR_EVALUATION_TOTAL_MAX}</span>
              </div>
              <div className="text-[11px] font-normal text-text-secondary">CP1–CP6</div>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {detail.students.map((student) => {
            const row = studentInputs[student.studentId] ?? {
              cp1: "",
              cp2: "",
              cp3: "",
              cp4: "",
              cp5: "",
            };
            const rowErrors = validation.students[student.studentId];
            const previewTotal = computeAdvisorEvaluationTotal([
              row.cp1,
              row.cp2,
              row.cp3,
              row.cp4,
              row.cp5,
              cp6Input,
            ]);

            const updateField = (field: keyof StudentCriterionInputs, val: string) => {
              setStudentInputs((prev) => ({
                ...prev,
                [student.studentId]: {
                  ...(prev[student.studentId] ?? row),
                  [field]: val,
                },
              }));
            };

            return (
              <TableRow key={student.studentId}>
                <TableCell className="pl-3 font-medium text-text-primary whitespace-normal">
                  <div>{student.studentName}</div>
                  {student.universityStudentId && (
                    <div className="text-xs font-normal text-text-secondary">
                      {student.universityStudentId}
                    </div>
                  )}
                </TableCell>
                {ADVISOR_EVALUATION_CRITERIA.map((criterion) => {
                  const fieldError = rowErrors?.[criterion.key];
                  return (
                    <TableCell key={criterion.key} className="align-top">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max={criterion.max}
                        disabled={readOnly || busy}
                        aria-label={`${student.studentName} ${criterion.label} ${criterion.name}`}
                        aria-invalid={Boolean(fieldError)}
                        value={row[criterion.key]}
                        onChange={(event) => updateField(criterion.key, event.target.value)}
                        className="w-24 rounded-none border-border-default bg-bg-surface text-right tabular-nums"
                      />
                      {fieldError && (
                        <p role="alert" className="mt-1 max-w-28 whitespace-normal text-xs text-destructive">
                          {fieldError}
                        </p>
                      )}
                    </TableCell>
                  );
                })}
                <TableCell className="pr-3 text-right font-semibold tabular-nums text-text-primary">
                  {previewTotal}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
          <p className="text-xs text-text-secondary">
            {hasUnsavedChanges
              ? "Save your draft changes before submitting this evaluation."
              : "Saving a draft allows partial scores. Submission requires all CP1–CP6 criteria filled."}
          </p>
          <div className="flex flex-wrap gap-3">
            <LoadingButton
              type="button"
              variant="outline"
              isLoading={isSaving}
              loadingText="Saving draft…"
              disabled={busy || !hasUnsavedChanges || validation.hasErrors}
              onClick={onSaveDraft}
              className="rounded-none"
            >
              Save Draft
            </LoadingButton>
            <LoadingButton
              type="button"
              isLoading={isSubmitting}
              loadingText="Submitting…"
              disabled={busy || hasUnsavedChanges || !detail.canSubmit || validation.hasErrors}
              onClick={onOpenSubmit}
              className="rounded-none bg-brand-primary text-primary-foreground hover:bg-brand-hover"
            >
              Submit Evaluation
            </LoadingButton>
          </div>
        </div>
      )}
    </div>
  );
}
