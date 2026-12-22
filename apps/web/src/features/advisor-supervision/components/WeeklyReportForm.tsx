"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DatePicker,
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
  SideDrawer,
} from "@/shared/components";
import { getFriendlyErrorMessage } from "@/shared/utils";
import { useCreateReport, useUpdateReport } from "../hooks";
import type {
  AssignedGroupSummary,
  UpdateReportPayload,
  WeeklyProgressAssessment,
  WeeklyReportDetail,
} from "../types";
import { validateReportDraft } from "../utils/report-form.util";

interface WeeklyReportFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: AssignedGroupSummary[];
  report?: WeeklyReportDetail | null;
  defaultGroupId?: string;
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
}: WeeklyReportFormProps) {
  const [form, setForm] = useState<FormState>(() =>
    initialState(groups, report, defaultGroupId),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = Boolean(report);

  const createMutation = useCreateReport();
  const updateMutation = useUpdateReport(report?.id ?? "");
  const isPending = createMutation.isPending || updateMutation.isPending;

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const validationError = validateReportDraft(form);
    if (validationError) {
      setFormError(validationError);
      return;
    }
    const week = Number(form.reportingWeek);

    const narrative = {
      ...(form.accomplishments.trim()
        ? { accomplishments: form.accomplishments.trim() }
        : {}),
      ...(form.incompleteWork.trim()
        ? { incompleteWork: form.incompleteWork.trim() }
        : {}),
      ...(form.challenges.trim() ? { challenges: form.challenges.trim() } : {}),
      ...(form.recommendations.trim()
        ? { recommendations: form.recommendations.trim() }
        : {}),
      ...(form.overallAssessment.trim()
        ? { overallAssessment: form.overallAssessment.trim() }
        : {}),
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
      } else {
        await createMutation.mutateAsync({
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
      }
      onOpenChange(false);
    } catch (error) {
      setFormError(getFriendlyErrorMessage(error));
    }
  };

  return (
    <SideDrawer
      open={open}
      onClose={() => onOpenChange(false)}
      size="lg"
      dismissible={!isPending}
      title={
        isEdit
          ? `Edit Weekly Report — Week ${report?.reportingWeek}`
          : "Create Weekly Group Report"
      }
      subtitle={
        isEdit
          ? report?.groupName
          : "Record weekly group progress, challenges, and recommendations."
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
          >
            Cancel
          </Button>
          <LoadingButton
            type="submit"
            form="weekly-report-form"
            isLoading={isPending}
            className="h-9 cursor-pointer rounded-none bg-[#48B5E8] px-4 text-sm font-medium text-white hover:bg-[#279FD8]"
          >
            {isEdit ? "Save Changes" : "Create Draft"}
          </LoadingButton>
        </div>
      }
    >
      <form id="weekly-report-form" onSubmit={handleSubmit} className="space-y-4">
        {formError ? (
          <ErrorAlert error={formError} title="Report could not be saved" />
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {!isEdit ? (
            <FormField label="Project Group" htmlFor="report-group" required>
              <FilterSelect
                value={form.groupId}
                onValueChange={(value) => setField("groupId", value)}
                options={groups.map((group) => ({
                  value: group.id,
                  label: `${group.name} (${group.academicCycle.name})`,
                }))}
                ariaLabel="Project Group"
                searchPlaceholder="Search groups..."
                className="w-full sm:w-full"
              />
            </FormField>
          ) : (
            <FormField label="Project Group" htmlFor="report-group-readonly">
              <Input
                id="report-group-readonly"
                value={report?.groupName ?? ""}
                readOnly
                className="h-10 rounded-none border-[#E2E8F0] bg-[#F8FAFC]"
              />
            </FormField>
          )}

          <FormField label="Reporting Week" htmlFor="report-week" required>
            <Input
              id="report-week"
              type="number"
              min={1}
              max={52}
              value={form.reportingWeek}
              onChange={(e) => setField("reportingWeek", e.target.value)}
              className="h-10 rounded-none border-[#E2E8F0]"
            />
          </FormField>

          <FormField label="Period Start" htmlFor="report-start">
            <DatePicker
              id="report-start"
              value={form.periodStart}
              maxDate={form.periodEnd || undefined}
              onChange={(val) => setField("periodStart", val)}
              placeholder="Start date"
              className="w-full"
            />
          </FormField>

          <FormField label="Period End" htmlFor="report-end">
            <DatePicker
              id="report-end"
              value={form.periodEnd}
              minDate={form.periodStart || undefined}
              onChange={(val) => setField("periodEnd", val)}
              placeholder="End date"
              className="w-full"
            />
          </FormField>
        </div>

        <FormField
          label="Group Accomplishments"
          htmlFor="report-accomplishments"
          required
        >
          <textarea
            id="report-accomplishments"
            rows={3}
            value={form.accomplishments}
            onChange={(e) => setField("accomplishments", e.target.value)}
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
          />
        </FormField>

        <FormField label="Incomplete Work" htmlFor="report-incomplete" required>
          <textarea
            id="report-incomplete"
            rows={2}
            value={form.incompleteWork}
            onChange={(e) => setField("incompleteWork", e.target.value)}
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
          />
        </FormField>

        <FormField label="Challenges" htmlFor="report-challenges" required>
          <textarea
            id="report-challenges"
            rows={2}
            value={form.challenges}
            onChange={(e) => setField("challenges", e.target.value)}
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
          />
        </FormField>

        <FormField
          label="Advisor Recommendations"
          htmlFor="report-recommendations"
          required
        >
          <textarea
            id="report-recommendations"
            rows={2}
            value={form.recommendations}
            onChange={(e) => setField("recommendations", e.target.value)}
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
          />
        </FormField>

        <FormField
          label="Overall Group Assessment"
          htmlFor="report-assessment"
          required
        >
          <textarea
            id="report-assessment"
            rows={2}
            value={form.overallAssessment}
            onChange={(e) => setField("overallAssessment", e.target.value)}
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
          />
        </FormField>

        <FormField
          label="Overall Progress"
          htmlFor="report-progress"
          hint="Used on dashboards to flag groups that need attention."
        >
          <FilterSelect
            value={form.overallProgress}
            onValueChange={(value) =>
              setField("overallProgress", value as WeeklyProgressAssessment)
            }
            options={[
              { value: "ON_TRACK", label: "On Track" },
              { value: "NEEDS_ATTENTION", label: "Needs Attention" },
              { value: "AT_RISK", label: "At Risk" },
            ]}
            ariaLabel="Overall Progress"
            searchPlaceholder="Filter progress..."
            className="w-full sm:w-full"
          />
        </FormField>
      </form>
    </SideDrawer>
  );
}
