import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  computeAdvisorEvaluationTotal,
  hasAtMostTwoDecimalPlaces,
  validateCriterionScoreInput,
} from "../constants/advisor-evaluation.constants";
import type { AdvisorEvaluationDetailDto } from "../types/advisor-evaluation.types";
import {
  buildSaveDraftPayload,
  buildStudentInputsFromDetail,
  hasUnsavedEvaluationChanges,
  resolveCp6InputFromDetail,
  resolveEffectiveGroupId,
  validateEvaluationInputs,
} from "../utils/advisor-evaluation-state";
import { AdvisorEvaluationDetailPanel } from "./AdvisorEvaluationDetailPanel";
import { DepartmentHeadEvaluationReviewPanel } from "./DepartmentHeadEvaluationReviewPanel";

function makeDetail(overrides: Partial<AdvisorEvaluationDetailDto> = {}): AdvisorEvaluationDetailDto {
  return {
    id: "eval-a",
    groupId: "grp-a",
    groupName: "Group Alpha",
    academicCycleId: "cyc-1",
    academicCycleName: "2026 Senior Cycle",
    advisorId: "adv-1",
    advisorName: "Dr. Abebe",
    status: "DRAFT",
    version: 2,
    rosterCount: 1,
    submittedAt: null,
    submittedById: null,
    returnedAt: null,
    returnedById: null,
    returnReason: null,
    approvedAt: null,
    approvedById: null,
    submittedVersion: null,
    approvedVersion: null,
    updatedAt: "2026-06-01T10:00:00.000Z",
    rubricVersion: "v1",
    advisorAssignmentId: "assign-1",
    cp6Mark: 2.5,
    students: [
      {
        studentId: "stu-1",
        studentName: "Dawit Mekonnen",
        universityStudentId: "UGR/1001/16",
        cp1Mark: 2.5,
        cp2Mark: 2.75,
        cp3Mark: 3.5,
        cp4Mark: 3,
        cp5Mark: 2.25,
        advisorEvaluationMark: 16.5,
      },
    ],
    currentRoster: [
      {
        studentId: "stu-1",
        studentUserId: "usr-1",
        studentName: "Dawit Mekonnen",
        universityStudentId: "UGR/1001/16",
        isInEvaluationSnapshot: true,
      },
    ],
    canEdit: true,
    canSubmit: true,
    canApprove: false,
    canReturn: false,
    ...overrides,
  };
}

test("Advisor Save Draft and Submit resolve effectiveGroupId when first group is auto-selected", () => {
  const summaries = [{ groupId: "grp-a" }, { groupId: "grp-b" }];
  assert.equal(resolveEffectiveGroupId(null, summaries), "grp-a");
  assert.equal(resolveEffectiveGroupId("grp-b", summaries), "grp-b");
  assert.equal(resolveEffectiveGroupId(null, []), null);

  const detail = makeDetail();
  const cp6 = resolveCp6InputFromDetail(detail, null);
  const students = buildStudentInputsFromDetail(detail, {});
  const payload = buildSaveDraftPayload(detail, cp6, students);

  assert.equal(payload.expectedVersion, 2);
  assert.equal(payload.cp6Mark, 2.5);
  assert.deepEqual(payload.students, [
    {
      studentId: "stu-1",
      cp1Mark: 2.5,
      cp2Mark: 2.75,
      cp3Mark: 3.5,
      cp4Mark: 3,
      cp5Mark: 2.25,
    },
  ]);

  const submitValidation = validateEvaluationInputs(detail, cp6, students, true);
  assert.equal(submitValidation.hasErrors, false);
});

test("Switching groups resets unsaved overrides and prevents CP6 or student marks from leaking across groups", () => {
  const groupA = makeDetail({
    groupId: "grp-a",
    groupName: "Group Alpha",
    cp6Mark: 2,
    students: [
      {
        studentId: "stu-a",
        studentName: "Student A",
        universityStudentId: "UGR/1001/16",
        cp1Mark: 2,
        cp2Mark: 2,
        cp3Mark: 3,
        cp4Mark: 3,
        cp5Mark: 2,
        advisorEvaluationMark: 14,
      },
    ],
  });
  const groupB = makeDetail({
    groupId: "grp-b",
    groupName: "Group Beta",
    cp6Mark: 3,
    students: [
      {
        studentId: "stu-b",
        studentName: "Student B",
        universityStudentId: "UGR/1002/16",
        cp1Mark: 1,
        cp2Mark: 1,
        cp3Mark: 2,
        cp4Mark: 2,
        cp5Mark: 1,
        advisorEvaluationMark: 10,
      },
    ],
  });

  const unsavedCp6Override = "2.75";
  const unsavedStudentOverrides = {
    "stu-a": { cp1: "3", cp2: "3", cp3: "4", cp4: "4", cp5: "3" },
  };
  assert.equal(hasUnsavedEvaluationChanges(unsavedCp6Override, unsavedStudentOverrides), true);

  // After switching groups, overrides are reset to null / {}.
  const resetCp6Override: string | null = null;
  const resetStudentOverrides = {};
  assert.equal(hasUnsavedEvaluationChanges(resetCp6Override, resetStudentOverrides), false);

  assert.equal(resolveCp6InputFromDetail(groupB, resetCp6Override), "3");
  assert.deepEqual(buildStudentInputsFromDetail(groupB, resetStudentOverrides), {
    "stu-b": { cp1: "1", cp2: "1", cp3: "2", cp4: "2", cp5: "1" },
  });
  assert.notEqual(resolveCp6InputFromDetail(groupA, resetCp6Override), resolveCp6InputFromDetail(groupB, resetCp6Override));
});

test("Decimal scoring accepts at most two decimal places and enforces criterion bounds", () => {
  assert.equal(hasAtMostTwoDecimalPlaces("0"), true);
  assert.equal(hasAtMostTwoDecimalPlaces("2.5"), true);
  assert.equal(hasAtMostTwoDecimalPlaces("2.75"), true);
  assert.equal(hasAtMostTwoDecimalPlaces("2.755"), false);

  assert.equal(validateCriterionScoreInput("2.75", 3, "CP1"), undefined);
  assert.match(validateCriterionScoreInput("2.755", 3, "CP1") ?? "", /at most 2 decimal places/);
  assert.match(validateCriterionScoreInput("3.01", 3, "CP1") ?? "", /between 0 and 3/);
  assert.match(validateCriterionScoreInput("-0.5", 3, "CP1") ?? "", /at most 2 decimal places/);
  assert.equal(validateCriterionScoreInput("3.75", 4, "CP3"), undefined);
  assert.match(validateCriterionScoreInput("", 3, "CP6", true) ?? "", /required/);

  assert.equal(computeAdvisorEvaluationTotal(["2.5", "2.75", "3.5", "3", "2.25", "2.5"]), "16.50");
  assert.equal(computeAdvisorEvaluationTotal(["2.5", "2.755", "3.5", "3", "2.25", "2.5"]), "—");
});

test("AdvisorEvaluationDetailPanel renders rubric headers, inline errors, and returned reason", () => {
  const detail = makeDetail({
    status: "RETURNED",
    returnReason: "Please verify CP3 marks against lab attendance.",
  });
  const cp6 = "2.755";
  const studentInputs = buildStudentInputsFromDetail(detail, {});
  const validation = validateEvaluationInputs(detail, cp6, studentInputs, false);

  const html = renderToStaticMarkup(
    React.createElement(AdvisorEvaluationDetailPanel, {
      detail,
      cp6Input: cp6,
      setCp6Input: () => {},
      studentInputs,
      setStudentInputs: () => {},
      validation,
      hasUnsavedChanges: true,
      onSaveDraft: () => {},
      onOpenSubmit: () => {},
      isSaving: false,
      isSubmitting: false,
      feedbackMessage: null,
      errorMessage: null,
    }),
  );

  assert.match(html, /Group Alpha/);
  assert.match(html, /Unsaved changes/);
  assert.match(html, /Returned for Correction/);
  assert.match(html, /Please verify CP3 marks against lab attendance/);
  assert.match(html, /CP1 \(\/3\)/);
  assert.match(html, /CP3 \(\/4\)/);
  assert.match(html, /at most 2 decimal places/);
});

test("DepartmentHeadEvaluationReviewPanel renders approve/return actions when submitted and locks after approval", () => {
  const submittedDetail = makeDetail({
    status: "SUBMITTED",
    submittedAt: "2026-06-05T09:00:00.000Z",
    canEdit: false,
    canSubmit: false,
    canApprove: true,
    canReturn: true,
  });

  const submittedHtml = renderToStaticMarkup(
    React.createElement(DepartmentHeadEvaluationReviewPanel, {
      detail: submittedDetail,
      historyItems: [
        {
          id: "hist-1",
          evaluationId: "eval-a",
          action: "SUBMITTED",
          actorId: "adv-1",
          actorName: "Dr. Abebe",
          version: 2,
          reason: null,
          createdAt: "2026-06-05T09:00:00.000Z",
        },
      ],
      errorMessage: null,
      feedbackMessage: null,
      isApproving: false,
      isReturning: false,
      onApprove: () => {},
      onOpenReturn: () => {},
    }),
  );

  assert.match(submittedHtml, /Approve Evaluation/);
  assert.match(submittedHtml, /Return for Correction/);
  assert.match(submittedHtml, /Attendance/);
  assert.match(submittedHtml, /16\.5\/20/);
  assert.match(submittedHtml, /Submitted for review/);

  const approvedDetail = makeDetail({
    status: "APPROVED",
    approvedVersion: 2,
    canEdit: false,
    canSubmit: false,
    canApprove: false,
    canReturn: false,
  });

  const approvedHtml = renderToStaticMarkup(
    React.createElement(DepartmentHeadEvaluationReviewPanel, {
      detail: approvedDetail,
      historyItems: [],
      errorMessage: null,
      feedbackMessage: "Evaluation approved successfully.",
      isApproving: false,
      isReturning: false,
      onApprove: () => {},
      onOpenReturn: () => {},
    }),
  );

  assert.match(approvedHtml, /Approved/);
  assert.match(approvedHtml, /Evaluation approved successfully/);
  assert.doesNotMatch(approvedHtml, /Approve Evaluation/);
  assert.doesNotMatch(approvedHtml, /Return for Correction/);
});
