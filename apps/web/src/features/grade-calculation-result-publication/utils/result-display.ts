import { parseDate } from "@/shared/utils";
import type { GradeMarks, ResultHistoryAction, ResultRecord, ResultStatus } from "../types/result.types";

export const RESULT_STATUS_LABELS: Record<ResultStatus, string> = {
  DRAFT: "Draft",
  FINALIZED: "Finalized",
  PUBLISHED: "Published",
};

export const RESULT_HISTORY_ACTION_LABELS: Record<ResultHistoryAction, string> = {
  CREATED: "Result created",
  DRAFT_UPDATED: "Individual mark updated",
  FINALIZED: "Result finalized",
  PUBLISHED: "Result published",
  APPEAL_REVISED: "Appeal revision applied",
};

export function formatMark(mark: number | null, max: number) {
  return mark === null ? "—" : `${mark}/${max}`;
}

export function formatUniversityStudentId(universityStudentId: string | null) {
  const trimmed = universityStudentId?.trim();
  return trimmed ? trimmed : "No university ID";
}

export function formatProjectTitle(
  record: Pick<ResultRecord, "projectTitle" | "approvedTitleId">,
) {
  const title = record.projectTitle?.trim();
  if (title) return title;
  return record.approvedTitleId ? `Title ${record.approvedTitleId}` : "Untitled project";
}

export function getGradeBreakdown(marks: GradeMarks) {
  return {
    documentation: marks.documentationMark,
    implementation: marks.implementationMark,
    proposal: marks.proposalMark,
    individual: marks.individualMark,
    total: marks.totalMark,
  };
}

const timestamp = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Addis_Ababa",
});

export function formatResultTimestamp(value: string) {
  const date = parseDate(value);
  return date ? `${timestamp.format(date)} EAT` : "—";
}
