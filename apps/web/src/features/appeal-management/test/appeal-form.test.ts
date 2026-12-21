import { describe, expect, test } from "vitest";
import { submitAppealFormSchema } from "../schemas/appeal.schema";

const SAMPLE_UUID = "11111111-1111-4111-8111-111111111111";

describe("Student Result Appeal Frontend Schema", () => {
  test("accepts valid multi-component appeal with CP1-CP6 criteria and confirmation", () => {
    const res = submitAppealFormSchema.safeParse({
      finalResultId: SAMPLE_UUID,
      confirmAccuracy: true,
      components: [
        {
          componentType: "DOCUMENTATION",
          explanation: "Documentation evidence in appendix B was omitted from scoring.",
        },
        {
          componentType: "ADVISOR_EVALUATION",
          advisorCriteria: ["CP1", "CP3"],
          explanation: "Weekly meeting logs show consistent attendance for CP1 and CP3.",
        },
      ],
    });
    expect(res.success).toBe(true);
  });

  test("rejects missing accuracy confirmation", () => {
    const res = submitAppealFormSchema.safeParse({
      finalResultId: SAMPLE_UUID,
      confirmAccuracy: false,
      components: [
        {
          componentType: "IMPLEMENTATION",
          explanation: "Implementation demo satisfied all functional acceptance criteria.",
        },
      ],
    });
    expect(res.success).toBe(false);
  });

  test("rejects Advisor Evaluation without CP1-CP6 criteria", () => {
    const res = submitAppealFormSchema.safeParse({
      finalResultId: SAMPLE_UUID,
      confirmAccuracy: true,
      components: [
        {
          componentType: "ADVISOR_EVALUATION",
          explanation: "Requesting a review of the advisor evaluation criteria scores.",
        },
      ],
    });
    expect(res.success).toBe(false);
  });

  test("rejects short explanations", () => {
    const res = submitAppealFormSchema.safeParse({
      finalResultId: SAMPLE_UUID,
      confirmAccuracy: true,
      components: [
        {
          componentType: "PROPOSAL",
          explanation: "Too short",
        },
      ],
    });
    expect(res.success).toBe(false);
  });
});
