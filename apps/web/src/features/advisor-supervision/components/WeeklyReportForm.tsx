"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
} from "@/shared/components";
import { getFriendlyErrorMessage } from "@/shared/utils";
import { useCreateReport, useUpdateReport } from "../hooks";
import type {
  AssignedGroupSummary,
  UpdateReportPayload,
  WeeklyProgressAssessment,
  WeeklyReportDetail,
} from "../types";
import { validateReportFormFields } from "../utils/report-form.util";

interface WeeklyReportFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: AssignedGroupSummary[];
  report?: WeeklyReportDetail | null;
  defaultGroupId?: string;
  onCreated?: (reportId: string) => void;
}

interface FormState {
  groupId: string;
  reportingWeek: string;
  periodStart: string;
  periodEnd: string;
  accomplishments: string;
  incompleteWork: string;
  challenges: string;
  recommendations: string;
  overallAssessment: string;
  overallProgress: WeeklyProgressAssessment;
}

const PROGRESS_OPTIONS: { value: WeeklyProgressAssessment; label: string }[] = [
  { value: "ON_TRACK", label: "On Track" },
  { value: "NEEDS_ATTENTION", label: "Needs Attention" },
  { value: "AT_RISK", label: "At Risk" },
];

function toDateInput(value: string | null): string {
  return value ? value.slice(0, 10) : "";
}

function toIsoDate(value: string): string | null {
  return value ? new Date(`${value}T00:00:00.000Z`).toISOString() : null;
}

function initialState(
  groups: AssignedGroupSummary[],
  report: WeeklyReportDetail | null | undefined,
  defaultGroupId: string | undefined,
): FormState {
  return {
    groupId: report?.groupId ?? defaultGroupId ?? groups[0]?.id ?? "",
    reportingWeek: String(report?.reportingWeek ?? 1),
    periodStart: toDateInput(report?.periodStart ?? null),
    periodEnd: toDateInput(report?.periodEnd ?? null),
    accomplishments: report?.accomplishments ?? "",
    incompleteWork: report?.incompleteWork ?? "",
    challenges: report?.challenges ?? "",
    recommendations: report?.recommendations ?? "",
    overallAssessment: report?.overallAssessment ?? "",
    overallProgress: report?.overallProgress ?? "ON_TRACK",
  };
}

export function WeeklyReportForm({
  open,
  onOpenChange,
  groups,
  report = null,
  defaultGroupId,
  onCreated,
}: WeeklyReportFormProps) {
  const [form, setForm] = useState<FormState>(() =>
    initialState(groups, report, defaultGroupId),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = Boolean(report);

  const createMutation = useCreateReport();
  const updateMutation = useUpdateReport(report?.id ?? "");
  const isPending = createMutation.isPending || updateMutation.isPending;

  const groupOptions = groups.map((group) => ({
    value: group.id,
    label: `${group.name} (${group.academicCycle.name})`,
  }));

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const errors = validateReportFormFields(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("Please complete all required weekly report fields.");
      return;
    }

    setFieldErrors({});
    const week = Number(form.reportingWeek);
    const narrative = {
      accomplishments: form.accomplishments.trim(),
      incompleteWork: form.incompleteWork.trim(),
      challenges: form.challenges.trim(),
      recommendations: form.recommendations.trim(),
      overallAssessment: form.overallAssessment.trim(),
    };

    try {
      if (isEdit && report) {
        const payload: UpdateReportPayload = {
          reportingWeek: week,
          periodStart: toIsoDate(form.periodStart),
          periodEnd: toIsoDate(form.periodEnd),
          overallProgress: form.overallProgress,
          ...narrative,
        };
        await updateMutation.mutateAsync(payload);
        onOpenChange(false);
      } else {
        const response = await createMutation.mutateAsync({
          groupId: form.groupId,
          reportingWeek: week,
          ...(toIsoDate(form.periodStart)
            ? { periodStart: toIsoDate(form.periodStart)! }
            : {}),
          ...(toIsoDate(form.periodEnd)
            ? { periodEnd: toIsoDate(form.periodEnd)! }
            : {}),
          overallProgress: form.overallProgress,
          ...narrative,
        });
        const createdId = response.data?.report?.id;
        onOpenChange(false);
        if (createdId && onCreated) {
          onCreated(createdId);
        }
      }
    } catch (error) {
      setFormError(getFriendlyErrorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-none border-border-default bg-bg-surface sm:max-w-3xl">
        <DialogHeader className="border-b border-border-default pb-3">
          <DialogTitle className="text-lg font-semibold text-text-primary">
            {isEdit
              ? `Edit Weekly Report — Week ${report?.reportingWeek}`
              : "New Weekly Group Report"}
          </DialogTitle>
          {!isEdit ? (
            <p className="text-xs text-text-secondary">
              Step 1 of 2: Save the group narrative as a draft. Next, complete
              individual student evaluations before submitting.
            </p>
          ) : null}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
          {formError ? (
            <ErrorAlert
              error={formError}
              title="Report could not be saved"
              onDismiss={() => setFormError(null)}
            />
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {!isEdit ? (
              <FormField
                label="Project Group"
                htmlFor="report-group"
                required
                error={fieldErrors.groupId}
              >
                <FilterSelect
                  ariaLabel="Project group"
                  value={form.groupId}
                  onValueChange={(value) => setField("groupId", value)}
                  options={groupOptions}
                  placeholder="Select project group"
                  searchPlaceholder="Search groups..."
                  className="sm:w-full"
                />
              </FormField>
            ) : (
              <FormField label="Project Group" htmlFor="report-group-readonly">
                <Input
                  id="report-group-readonly"
                  value={report?.groupName ?? ""}
                  readOnly
                  className="h-10 rounded-none border-border-default bg-bg-main"
                />
              </FormField>
            )}

            <FormField
              label="Reporting Week"
              htmlFor="report-week"
              required
              error={fieldErrors.reportingWeek}
            >
              <Input
                id="report-week"
                type="number"
                min={1}
                max={52}
                value={form.reportingWeek}
                onChange={(e) => setField("reportingWeek", e.target.value)}
                className="h-10 rounded-none border-border-default bg-bg-surface"
              />
            </FormField>

            <FormField label="Period Start" htmlFor="report-start">
              <Input
                id="report-start"
                type="date"
                value={form.periodStart}
                onChange={(e) => setField("periodStart", e.target.value)}
                className="h-10 rounded-none border-border-default bg-bg-surface"
              />
            </FormField>

            <FormField
              label="Period End"
              htmlFor="report-end"
              error={fieldErrors.periodEnd}
            >
              <Input
                id="report-end"
                type="date"
                value={form.periodEnd}
                onChange={(e) => setField("periodEnd", e.target.value)}
                className="h-10 rounded-none border-border-default bg-bg-surface"
              />
            </FormField>
          </div>

          <FormField
            label="Group Accomplishments"
            htmlFor="report-accomplishments"
            required
            error={fieldErrors.accomplishments}
          >
            <textarea
              id="report-accomplishments"
              rows={3}
              value={form.accomplishments}
              onChange={(e) => setField("accomplishments", e.target.value)}
              placeholder="Summarize completed deliverables and verified task progress..."
              className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <FormField
              label="Incomplete Work"
              htmlFor="report-incomplete"
              required
              error={fieldErrors.incompleteWork}
            >
              <textarea
                id="report-incomplete"
                rows={2}
                value={form.incompleteWork}
                onChange={(e) => setField("incompleteWork", e.target.value)}
                placeholder="List planned tasks or milestones not yet completed..."
                className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
              />
            </FormField>

            <FormField
              label="Challenges"
              htmlFor="report-challenges"
              required
              error={fieldErrors.challenges}
            >
              <textarea
                id="report-challenges"
                rows={2}
                value={form.challenges}
                onChange={(e) => setField("challenges", e.target.value)}
                placeholder="Describe technical, coordination, or timeline blockers..."
                className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <FormField
              label="Advisor Recommendations"
              htmlFor="report-recommendations"
              required
              error={fieldErrors.recommendations}
            >
              <textarea
                id="report-recommendations"
                rows={2}
                value={form.recommendations}
                onChange={(e) => setField("recommendations", e.target.value)}
                placeholder="Action items and guidance for next week..."
                className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
              />
            </FormField>

            <FormField
              label="Overall Group Assessment"
              htmlFor="report-assessment"
              required
              error={fieldErrors.overallAssessment}
            >
              <textarea
                id="report-assessment"
                rows={2}
                value={form.overallAssessment}
                onChange={(e) => setField("overallAssessment", e.target.value)}
                placeholder="Overall assessment of team pace and readiness..."
                className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
              />
            </FormField>
          </div>

          <FormField
            label="Overall Progress"
            htmlFor="report-progress"
            hint="Used on dashboards to flag groups that need attention."
          >
            <FilterSelect
              ariaLabel="Overall progress"
              value={form.overallProgress}
              onValueChange={(value) =>
                setField("overallProgress", value as WeeklyProgressAssessment)
              }
              options={PROGRESS_OPTIONS}
              placeholder="Select progress"
              className="sm:w-64"
            />
          </FormField>

          <div className="flex justify-end gap-2 border-t border-border-default pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-10 rounded-none border-border-default bg-bg-surface px-4 text-sm text-text-primary hover:bg-bg-hover"
            >
              Cancel
            </Button>
            <LoadingButton
              type="submit"
              isLoading={isPending}
              className="h-10 rounded-none bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-hover"
            >
              {isEdit ? "Save Changes" : "Create Draft & Evaluate Students"}
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
