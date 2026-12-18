export const MAX_REPORTING_WEEK = 52;

export interface ReportDraftInput {
  groupId: string;
  reportingWeek: string;
  periodStart: string;
  periodEnd: string;
}

export function validateReportDraft(input: ReportDraftInput): string | null {
  if (!input.groupId) {
    return "Please select a project group.";
  }

  const week = Number(input.reportingWeek);
  if (!Number.isInteger(week) || week < 1 || week > MAX_REPORTING_WEEK) {
    return `Reporting week must be between 1 and ${MAX_REPORTING_WEEK}.`;
  }

  if (
    input.periodStart &&
    input.periodEnd &&
    input.periodStart > input.periodEnd
  ) {
    return "Period start cannot be after period end.";
  }

  return null;
}
