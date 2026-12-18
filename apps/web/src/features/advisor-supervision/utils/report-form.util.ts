import type { WeeklyRatingScale, WeeklyReportDetail } from "../types";

export const MAX_REPORTING_WEEK = 52;

export interface ReportDraftInput {
  groupId: string;
  reportingWeek: string;
  periodStart: string;
  periodEnd: string;
}

export interface ReportNarrativeInput extends ReportDraftInput {
  accomplishments: string;
  incompleteWork: string;
  challenges: string;
  recommendations: string;
  overallAssessment: string;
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

export function validateReportFormFields(
  input: ReportNarrativeInput,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.groupId) {
    errors.groupId = "Please select a project group.";
  }

  const week = Number(input.reportingWeek);
  if (!Number.isInteger(week) || week < 1 || week > MAX_REPORTING_WEEK) {
    errors.reportingWeek = `Reporting week must be between 1 and ${MAX_REPORTING_WEEK}.`;
  }

  if (
    input.periodStart &&
    input.periodEnd &&
    input.periodStart > input.periodEnd
  ) {
    errors.periodEnd = "Period end cannot be before period start.";
  }

  if (!input.accomplishments.trim()) {
    errors.accomplishments = "Group accomplishments are required.";
  }
  if (!input.incompleteWork.trim()) {
    errors.incompleteWork = "Incomplete work is required.";
  }
  if (!input.challenges.trim()) {
    errors.challenges = "Challenges are required.";
  }
  if (!input.recommendations.trim()) {
    errors.recommendations = "Advisor recommendations are required.";
  }
  if (!input.overallAssessment.trim()) {
    errors.overallAssessment = "Overall group assessment is required.";
  }

  return errors;
}

export function getMissingReportSubmissionItems(
  report: WeeklyReportDetail,
  activeMemberIds: readonly string[],
  ratingScale?: WeeklyRatingScale,
): string[] {
  const missing: string[] = [];

  if (!report.accomplishments?.trim()) missing.push("Group accomplishments");
  if (!report.incompleteWork?.trim()) missing.push("Incomplete work");
  if (!report.challenges?.trim()) missing.push("Challenges");
  if (!report.recommendations?.trim()) missing.push("Advisor recommendations");
  if (!report.overallAssessment?.trim()) missing.push("Overall assessment");

  if (activeMemberIds.length === 0) {
    missing.push("At least one active group member");
    return missing;
  }

  const evalByStudent = new Map(
    report.evaluations.map((item) => [item.studentId, item]),
  );

  let missingMembers = 0;
  let missingRatings = 0;
  for (const studentId of activeMemberIds) {
    const entry = evalByStudent.get(studentId);
    if (!entry || !entry.feedback.trim()) {
      missingMembers += 1;
    } else if (ratingScale?.enabled && entry.rating === null) {
      missingRatings += 1;
    }
  }

  if (missingMembers > 0) {
    missing.push(
      `Save evaluations for ${missingMembers} remaining group member${
        missingMembers === 1 ? "" : "s"
      }`,
    );
  }
  if (missingRatings > 0) {
    missing.push(
      `Select ratings for ${missingRatings} group member${
        missingRatings === 1 ? "" : "s"
      }`,
    );
  }

  return missing;
}
