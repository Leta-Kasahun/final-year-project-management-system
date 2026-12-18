import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { AppealStatus } from "../../../generated/prisma/client.js";
import {
  submitAppealBodySchema,
  appealIdParamsSchema,
  listAppealsQuerySchema,
  appealDecisionBodySchema,
  updateAppealStatusBodySchema,
  reviseResultBodySchema,
} from "../schemas/appeal.schema.js";

describe("Module 9 Unit Tests - Appeal Management", () => {
  test("accepts a valid appeal without an optional component", () => {
    const result = submitAppealBodySchema.safeParse({
      gradeId: randomUUID(),
      explanation: "I request a review because I believe my assessment was not recorded correctly.",
    });
    expect(result.success).toBe(true);
  });

  test("accepts a valid appeal with a component", () => {
    const result = submitAppealBodySchema.safeParse({
      gradeId: randomUUID(),
      componentId: randomUUID(),
      explanation: "Please review this component because I believe the recorded score is incorrect.",
    });
    expect(result.success).toBe(true);
  });

  test("rejects invalid grade and component IDs", () => {
    expect(submitAppealBodySchema.safeParse({
      gradeId: "invalid-id",
      explanation: "I request a review because I believe my assessment was not recorded correctly.",
    }).success).toBe(false);

    expect(submitAppealBodySchema.safeParse({
      gradeId: randomUUID(),
      componentId: "invalid-id",
      explanation: "I request a review because I believe my assessment was not recorded correctly.",
    }).success).toBe(false);
  });

  test("rejects explanations shorter than 20 characters", () => {
    expect(submitAppealBodySchema.safeParse({
      gradeId: randomUUID(),
      explanation: "Too short",
    }).success).toBe(false);
  });

  test("validates appeal ID parameters", () => {
    expect(appealIdParamsSchema.safeParse({ appealId: randomUUID() }).success).toBe(true);
    expect(appealIdParamsSchema.safeParse({ appealId: "wrong-id" }).success).toBe(false);
  });

  test("applies pagination defaults and rejects invalid limits", () => {
    expect(listAppealsQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(listAppealsQuerySchema.safeParse({ page: 0, limit: 20 }).success).toBe(false);
    expect(listAppealsQuerySchema.safeParse({ page: 1, limit: 101 }).success).toBe(false);
  });

  test("validates reviewer decisions", () => {
    expect(appealDecisionBodySchema.safeParse({
      outcome: "APPROVED",
      explanation: "The review confirms that the original assessment requires correction.",
    }).success).toBe(true);

    expect(appealDecisionBodySchema.safeParse({
      outcome: "A",
      explanation: "The review confirms that the original assessment requires correction.",
    }).success).toBe(false);
  });

  test("accepts valid appeal statuses and rejects invalid ones", () => {
    expect(updateAppealStatusBodySchema.safeParse({
      status: AppealStatus.UNDER_REVIEW,
    }).success).toBe(true);

    expect(updateAppealStatusBodySchema.safeParse({
      status: "INVALID_STATUS",
    }).success).toBe(false);
  });

  test("validates result revisions", () => {
    expect(reviseResultBodySchema.safeParse({
      revisedScore: 75.5,
      revisedComments: "Score corrected after review.",
      reason: "The review identified an error in the original recorded assessment.",
    }).success).toBe(true);

    expect(reviseResultBodySchema.safeParse({
      revisedScore: -1,
      reason: "The review identified an error in the original recorded assessment.",
    }).success).toBe(false);

    expect(reviseResultBodySchema.safeParse({
      revisedScore: 75,
      reason: "Too short",
    }).success).toBe(false);
  });
});
