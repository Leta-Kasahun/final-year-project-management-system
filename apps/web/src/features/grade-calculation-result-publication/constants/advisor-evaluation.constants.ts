import type { AdvisorEvaluationStatus } from "../types/advisor-evaluation.types";

export const ADVISOR_EVALUATION_CRITERIA = [
  { key: "cp1", field: "cp1Mark", label: "CP1", name: "Attendance", max: 3 },
  { key: "cp2", field: "cp2Mark", label: "CP2", name: "Active Participation", max: 3 },
  { key: "cp3", field: "cp3Mark", label: "CP3", name: "Technical Knowledge & Skills", max: 4 },
  { key: "cp4", field: "cp4Mark", label: "CP4", name: "Response to Advisor Feedback", max: 4 },
  { key: "cp5", field: "cp5Mark", label: "CP5", name: "Roles and Responsibility", max: 3 },
] as const;

export const ADVISOR_EVALUATION_CP6 = {
  key: "cp6",
  field: "cp6Mark",
  label: "CP6",
  name: "Overall Performance of the Team",
  max: 3,
} as const;

export const ADVISOR_EVALUATION_TOTAL_MAX = 20;

export const ADVISOR_EVALUATION_STATUS_LABELS: Record<
  AdvisorEvaluationStatus | "NOT_STARTED",
  string
> = {
  NOT_STARTED: "Not Started",
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  RETURNED: "Returned for Correction",
  APPROVED: "Approved",
};

const TWO_DECIMAL_PATTERN = /^\d+(?:\.\d{1,2})?$/;

export function hasAtMostTwoDecimalPlaces(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return TWO_DECIMAL_PATTERN.test(trimmed);
}

export function validateCriterionScoreInput(
  rawValue: string,
  max: number,
  label: string,
  required = false,
): string | undefined {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return required ? `${label} score is required.` : undefined;
  }
  if (!TWO_DECIMAL_PATTERN.test(trimmed)) {
    return `${label} must be a non-negative number with at most 2 decimal places.`;
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > max) {
    return `${label} must be between 0 and ${max}.`;
  }
  return undefined;
}

export function parseNullableCriterionScore(rawValue: string): number | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function computeAdvisorEvaluationTotal(
  scores: readonly [string, string, string, string, string, string],
): string {
  if (scores.some((value) => value.trim() === "" || !TWO_DECIMAL_PATTERN.test(value.trim()))) {
    return "—";
  }
  const nums = scores.map((value) => Number(value.trim()));
  if (nums.some((n) => !Number.isFinite(n))) {
    return "—";
  }
  const cents = nums.reduce((acc, n) => acc + Math.round(n * 100), 0);
  return (cents / 100).toFixed(2);
}
