import {
  ADVISOR_EVALUATION_CP6,
  ADVISOR_EVALUATION_CRITERIA,
  parseNullableCriterionScore,
  validateCriterionScoreInput,
} from "../constants/advisor-evaluation.constants";
import type {
  AdvisorEvaluationDetailDto,
  AdvisorEvaluationSummaryDto,
  SaveAdvisorEvaluationDraftInput,
} from "../types/advisor-evaluation.types";

export interface StudentCriterionInputs {
  cp1: string;
  cp2: string;
  cp3: string;
  cp4: string;
  cp5: string;
}

export type StudentCriteriaOverrides = Record<string, StudentCriterionInputs>;

export interface EvaluationInputErrors {
  cp6?: string | undefined;
  students: Record<string, Partial<Record<keyof StudentCriterionInputs, string>>>;
  hasErrors: boolean;
  firstError?: string | undefined;
}

export function resolveEffectiveGroupId(
  selectedGroupId: string | null,
  items: readonly Pick<AdvisorEvaluationSummaryDto, "groupId">[] | undefined,
): string | null {
  return selectedGroupId ?? items?.[0]?.groupId ?? null;
}

export function buildStudentInputsFromDetail(
  detail: AdvisorEvaluationDetailDto | undefined,
  overrides: StudentCriteriaOverrides,
): Record<string, StudentCriterionInputs> {
  const result: Record<string, StudentCriterionInputs> = {};
  if (!detail) return result;
  for (const student of detail.students) {
    result[student.studentId] = overrides[student.studentId] ?? {
      cp1: student.cp1Mark !== null ? String(student.cp1Mark) : "",
      cp2: student.cp2Mark !== null ? String(student.cp2Mark) : "",
      cp3: student.cp3Mark !== null ? String(student.cp3Mark) : "",
      cp4: student.cp4Mark !== null ? String(student.cp4Mark) : "",
      cp5: student.cp5Mark !== null ? String(student.cp5Mark) : "",
    };
  }
  return result;
}

export function resolveCp6InputFromDetail(
  detail: AdvisorEvaluationDetailDto | undefined,
  cp6Override: string | null,
): string {
  if (cp6Override !== null) return cp6Override;
  return detail?.cp6Mark !== null && detail?.cp6Mark !== undefined
    ? String(detail.cp6Mark)
    : "";
}

export function hasUnsavedEvaluationChanges(
  cp6Override: string | null,
  studentOverrides: StudentCriteriaOverrides,
): boolean {
  return cp6Override !== null || Object.keys(studentOverrides).length > 0;
}

export function validateEvaluationInputs(
  detail: AdvisorEvaluationDetailDto,
  cp6Input: string,
  studentInputs: Record<string, StudentCriterionInputs>,
  requireComplete: boolean,
): EvaluationInputErrors {
  const cp6Error = validateCriterionScoreInput(
    cp6Input,
    ADVISOR_EVALUATION_CP6.max,
    ADVISOR_EVALUATION_CP6.label,
    requireComplete,
  );
  let firstError = cp6Error;
  const students: EvaluationInputErrors["students"] = {};

  for (const student of detail.students) {
    const row = studentInputs[student.studentId] ?? {
      cp1: "",
      cp2: "",
      cp3: "",
      cp4: "",
      cp5: "",
    };
    const rowErrors: Partial<Record<keyof StudentCriterionInputs, string>> = {};
    for (const criterion of ADVISOR_EVALUATION_CRITERIA) {
      const err = validateCriterionScoreInput(
        row[criterion.key],
        criterion.max,
        `${student.studentName} ${criterion.label}`,
        requireComplete,
      );
      if (err) {
        rowErrors[criterion.key] = err;
        firstError ??= err;
      }
    }
    if (Object.keys(rowErrors).length > 0) {
      students[student.studentId] = rowErrors;
    }
  }

  return {
    cp6: cp6Error,
    students,
    hasErrors: Boolean(firstError),
    firstError,
  };
}

export function buildSaveDraftPayload(
  detail: AdvisorEvaluationDetailDto,
  cp6Input: string,
  studentInputs: Record<string, StudentCriterionInputs>,
): SaveAdvisorEvaluationDraftInput {
  return {
    expectedVersion: detail.version,
    cp6Mark: parseNullableCriterionScore(cp6Input),
    students: detail.students.map((student) => {
      const row = studentInputs[student.studentId];
      return {
        studentId: student.studentId,
        cp1Mark: parseNullableCriterionScore(row?.cp1 ?? ""),
        cp2Mark: parseNullableCriterionScore(row?.cp2 ?? ""),
        cp3Mark: parseNullableCriterionScore(row?.cp3 ?? ""),
        cp4Mark: parseNullableCriterionScore(row?.cp4 ?? ""),
        cp5Mark: parseNullableCriterionScore(row?.cp5 ?? ""),
      };
    }),
  };
}
