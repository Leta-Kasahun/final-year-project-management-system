import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import {
  AppealAdvisorCriterion,
  AppealComponentDecisionType,
  AppealComponentType,
  AppealOverallRecommendation,
  AppealStatus,
  ResultStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import {
  advisorClarificationBodySchema,
  appealIdParamsSchema,
  assignCommitteeBodySchema,
  componentDecisionsBodySchema,
  finalizeDecisionBodySchema,
  listAppealsQuerySchema,
  reopenAppealBodySchema,
  requestInfoBodySchema,
  submitAppealBodySchema,
  submitReviewBodySchema,
} from "../schemas/appeal.schema.js";
import {
  canUploadEvidenceInStatus,
  computeAppealDeadline,
  deriveFinalAppealStatus,
  evaluateResultEligibility,
  getDaysRemaining,
  hasFileCountCapacity,
  isAdvisorConflictOfInterest,
  isValidComponentMark,
  isWithinAppealDeadline,
  redactAppealForViewer,
} from "../services/appeal-rules.util.js";
import type { AppealDetailDto } from "../types/appeal.types.js";

describe("Student Result Appeal Module — Domain Rules", () => {
  test("computes exact 7-calendar-day deadline from publication timestamp", () => {
    const publishedAt = new Date("2026-12-10T10:30:00.000Z");
    const deadline = computeAppealDeadline(publishedAt);
    expect(deadline.toISOString()).toBe("2026-12-17T10:30:00.000Z");
    expect(isWithinAppealDeadline(publishedAt, new Date("2026-12-17T10:29:59.000Z"))).toBe(true);
    expect(isWithinAppealDeadline(publishedAt, new Date("2026-12-17T10:30:01.000Z"))).toBe(false);
    expect(getDaysRemaining(deadline, new Date("2026-12-15T10:30:00.000Z"))).toBe(2);
    expect(getDaysRemaining(deadline, new Date("2026-12-18T00:00:00.000Z"))).toBe(0);
  });

  test("enforces eligibility: published only, one appeal per result, within 7 days", () => {
    const publishedAt = new Date("2026-12-15T08:00:00.000Z");
    const nowWithin = new Date("2026-12-18T08:00:00.000Z");
    const nowLate = new Date("2026-12-23T08:00:01.000Z");

    expect(
      evaluateResultEligibility({
        status: ResultStatus.FINALIZED,
        publishedAt: null,
        hasExistingAppeal: false,
        now: nowWithin,
      }).eligible,
    ).toBe(false);

    expect(
      evaluateResultEligibility({
        status: ResultStatus.PUBLISHED,
        publishedAt,
        hasExistingAppeal: true,
        now: nowWithin,
      }).eligible,
    ).toBe(false);

    expect(
      evaluateResultEligibility({
        status: ResultStatus.PUBLISHED,
        publishedAt,
        hasExistingAppeal: false,
        now: nowLate,
      }).eligible,
    ).toBe(false);

    expect(
      evaluateResultEligibility({
        status: ResultStatus.PUBLISHED,
        publishedAt,
        hasExistingAppeal: false,
        now: nowWithin,
      }).eligible,
    ).toBe(true);
  });

  test("derives APPROVED, PARTIALLY_APPROVED, and REJECTED from component decisions", () => {
    expect(
      deriveFinalAppealStatus([
        AppealComponentDecisionType.ACCEPTED,
        AppealComponentDecisionType.ACCEPTED,
      ]),
    ).toBe(AppealStatus.APPROVED);

    expect(
      deriveFinalAppealStatus([
        AppealComponentDecisionType.ACCEPTED,
        AppealComponentDecisionType.REJECTED,
      ]),
    ).toBe(AppealStatus.PARTIALLY_APPROVED);

    expect(
      deriveFinalAppealStatus([
        AppealComponentDecisionType.REJECTED,
        AppealComponentDecisionType.REJECTED,
      ]),
    ).toBe(AppealStatus.REJECTED);
  });

  test("validates component mark limits (30/30/20/20)", () => {
    expect(isValidComponentMark(AppealComponentType.DOCUMENTATION, 30)).toBe(true);
    expect(isValidComponentMark(AppealComponentType.DOCUMENTATION, 30.1)).toBe(false);
    expect(isValidComponentMark(AppealComponentType.IMPLEMENTATION, 0)).toBe(true);
    expect(isValidComponentMark(AppealComponentType.IMPLEMENTATION, -1)).toBe(false);
    expect(isValidComponentMark(AppealComponentType.PROPOSAL, 20)).toBe(true);
    expect(isValidComponentMark(AppealComponentType.PROPOSAL, 21)).toBe(false);
    expect(isValidComponentMark(AppealComponentType.ADVISOR_EVALUATION, 20)).toBe(true);
    expect(isValidComponentMark(AppealComponentType.ADVISOR_EVALUATION, 20.5)).toBe(false);
  });

  test("enforces max 5 supporting files across initial and additional-info rounds", () => {
    expect(hasFileCountCapacity(0, 5)).toBe(true);
    expect(hasFileCountCapacity(3, 2)).toBe(true);
    expect(hasFileCountCapacity(3, 3)).toBe(false);
    expect(hasFileCountCapacity(5, 1)).toBe(false);
    expect(canUploadEvidenceInStatus(AppealStatus.SUBMITTED)).toBe(true);
    expect(canUploadEvidenceInStatus(AppealStatus.RETURNED_FOR_INFORMATION)).toBe(true);
    expect(canUploadEvidenceInStatus(AppealStatus.UNDER_REVIEW)).toBe(false);
    expect(canUploadEvidenceInStatus(AppealStatus.CLOSED)).toBe(false);
  });

  test("detects advisor conflict of interest", () => {
    const advisorId = randomUUID();
    const otherId = randomUUID();
    expect(isAdvisorConflictOfInterest(advisorId, advisorId)).toBe(true);
    expect(isAdvisorConflictOfInterest(advisorId, otherId)).toBe(false);
    expect(isAdvisorConflictOfInterest(null, advisorId)).toBe(false);
  });

  test("redacts confidential notes, internal reviews, and internal history for students", () => {
    const detail = {
      id: randomUUID(),
      referenceCode: "APP-2026-123456",
      status: AppealStatus.UNDER_REVIEW,
      studentName: "Student One",
      studentUniversityId: "UGR/1001/15",
      groupId: randomUUID(),
      groupName: "Group A",
      academicCycleName: "2026",
      projectTitle: "FYPMS",
      finalResultId: randomUUID(),
      challengedComponents: [AppealComponentType.DOCUMENTATION],
      documentCount: 0,
      reviewCount: 2,
      assignedCommitteeId: randomUUID(),
      assignedCommitteeName: "Dr. Committee",
      correctionStatus: "NOT_REQUIRED",
      resultPublishedAt: new Date().toISOString(),
      deadlineAt: new Date().toISOString(),
      reopenCount: 0,
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      studentConfirmedAccuracy: true,
      originalResultSnapshot: null,
      currentResultSnapshot: null,
      independentReviewerId: null,
      independentReviewerName: null,
      originalAdvisorUserId: null,
      originalAdvisorName: null,
      departmentHeadInternalNotes: "TOP SECRET HEAD NOTE",
      finalDecisionExplanation: null,
      decidedByName: null,
      decidedAt: null,
      correctionReferenceId: null,
      correctionResultVersion: null,
      correctionCompletedAt: null,
      correctionError: "INTERNAL STACK TRACE",
      closedByName: null,
      closedAt: null,
      closureReason: null,
      components: [],
      documents: [],
      infoRequests: [],
      reviews: [
        {
          id: "r1",
          versionNumber: 1,
          reviewerName: "Dr. Secret",
          overallRecommendation: AppealOverallRecommendation.REJECT,
          overallSummary: "Private committee deliberation",
          studentVisibleSummary: null,
          submittedAt: new Date().toISOString(),
          components: [],
        },
        {
          id: "r2",
          versionNumber: 2,
          reviewerName: "Dr. Secret",
          overallRecommendation: AppealOverallRecommendation.PARTIALLY_APPROVE,
          overallSummary: "Private v2 deliberation",
          studentVisibleSummary: "Summary shared with student",
          submittedAt: new Date().toISOString(),
          components: [
            {
              id: "rc1",
              appealComponentId: "c1",
              componentType: AppealComponentType.DOCUMENTATION,
              finding: "Checked rubric",
              recommendation: AppealComponentDecisionType.ACCEPTED,
              recommendedMark: 26,
              recommendedCriteria: null,
              internalNotes: "PRIVATE REVIEWER COMMENT",
            },
          ],
        },
      ],
      componentDecisionHistory: [],
      history: [
        {
          id: "h1",
          action: "SUBMITTED",
          actorName: "Student One",
          actorRole: UserRole.STUDENT,
          fromStatus: null,
          toStatus: AppealStatus.SUBMITTED,
          reason: null,
          previousState: null,
          newState: null,
          isInternal: false,
          createdAt: new Date().toISOString(),
        },
        {
          id: "h2",
          action: "COMPONENT_DECIDED",
          actorName: "Dept Head",
          actorRole: UserRole.DEPARTMENT_HEAD,
          fromStatus: null,
          toStatus: null,
          reason: "Internal reason",
          previousState: null,
          newState: null,
          isInternal: true,
          createdAt: new Date().toISOString(),
        },
      ],
    } as AppealDetailDto;

    const redacted = redactAppealForViewer(detail, UserRole.STUDENT);
    expect(redacted.departmentHeadInternalNotes).toBeUndefined();
    expect(redacted.correctionError).toBeNull();
    expect(redacted.reviews).toHaveLength(1);
    expect(redacted.reviews[0]?.overallSummary).toBeUndefined();
    expect(redacted.reviews[0]?.reviewerName).toBe("Examiner Committee");
    expect(redacted.reviews[0]?.components[0]?.internalNotes).toBeUndefined();
    expect(redacted.history).toHaveLength(1);

    const headView = redactAppealForViewer(detail, UserRole.DEPARTMENT_HEAD);
    expect(headView.departmentHeadInternalNotes).toBe("TOP SECRET HEAD NOTE");
    expect(headView.reviews).toHaveLength(2);
    expect(headView.history).toHaveLength(2);
  });
});

describe("Student Result Appeal Module — Request Schemas", () => {
  test("accepts multi-component appeal including Advisor Evaluation CP1-CP6", () => {
    const res = submitAppealBodySchema.safeParse({
      finalResultId: randomUUID(),
      confirmAccuracy: true,
      components: [
        {
          componentType: AppealComponentType.DOCUMENTATION,
          explanation: "Documentation rubric criteria for testing evidence were omitted.",
        },
        {
          componentType: AppealComponentType.ADVISOR_EVALUATION,
          advisorCriteria: [AppealAdvisorCriterion.CP2, AppealAdvisorCriterion.CP4],
          explanation: "Weekly commit logs and meetings demonstrate full participation in CP2 and CP4.",
        },
      ],
    });
    expect(res.success).toBe(true);
  });

  test("rejects Advisor Evaluation appeal without CP1-CP6 criteria", () => {
    const res = submitAppealBodySchema.safeParse({
      finalResultId: randomUUID(),
      confirmAccuracy: true,
      components: [
        {
          componentType: AppealComponentType.ADVISOR_EVALUATION,
          explanation: "Requesting review of my advisor evaluation marks across criteria.",
        },
      ],
    });
    expect(res.success).toBe(false);
  });

  test("rejects appeal without accuracy confirmation or with duplicate components", () => {
    expect(
      submitAppealBodySchema.safeParse({
        finalResultId: randomUUID(),
        confirmAccuracy: false,
        components: [
          {
            componentType: AppealComponentType.PROPOSAL,
            explanation: "Proposal marks did not account for revised methodology section.",
          },
        ],
      }).success,
    ).toBe(false);

    expect(
      submitAppealBodySchema.safeParse({
        finalResultId: randomUUID(),
        confirmAccuracy: true,
        components: [
          {
            componentType: AppealComponentType.PROPOSAL,
            explanation: "Proposal marks did not account for revised methodology section.",
          },
          {
            componentType: AppealComponentType.PROPOSAL,
            explanation: "Duplicate proposal explanation should be rejected by schema.",
          },
        ],
      }).success,
    ).toBe(false);
  });

  test("validates workflow action schemas", () => {
    expect(appealIdParamsSchema.safeParse({ appealId: randomUUID() }).success).toBe(true);
    expect(listAppealsQuerySchema.parse({}).limit).toBe(20);
    expect(
      requestInfoBodySchema.safeParse({ message: "Please upload signed defense attendance sheet." }).success,
    ).toBe(true);
    expect(
      assignCommitteeBodySchema.safeParse({ committeeUserId: randomUUID() }).success,
    ).toBe(true);
    expect(
      submitReviewBodySchema.safeParse({
        overallRecommendation: AppealOverallRecommendation.PARTIALLY_APPROVE,
        overallSummary: "Reviewed all submitted evidence against the official rubric.",
        components: [
          {
            appealComponentId: randomUUID(),
            finding: "Documentation appendix B was present and meets full rubric.",
            recommendation: AppealComponentDecisionType.ACCEPTED,
            recommendedMark: 26,
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      componentDecisionsBodySchema.safeParse({
        decisions: [
          {
            appealComponentId: randomUUID(),
            decision: AppealComponentDecisionType.ACCEPTED,
            reason: "Committee verified the missing appendix B evidence.",
            revisedMark: 26,
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      finalizeDecisionBodySchema.safeParse({
        explanation: "Appeal is approved based on verified rubric evidence.",
      }).success,
    ).toBe(true);
    expect(
      reopenAppealBodySchema.safeParse({
        reason: "Short",
      }).success,
    ).toBe(false);
    expect(
      reopenAppealBodySchema.safeParse({
        reason: "Administrative error: attached committee review belonged to another student.",
      }).success,
    ).toBe(true);
    expect(
      advisorClarificationBodySchema.safeParse({
        clarification: "Student missed two weekly meetings documented in supervision logs.",
      }).success,
    ).toBe(true);
  });
});
