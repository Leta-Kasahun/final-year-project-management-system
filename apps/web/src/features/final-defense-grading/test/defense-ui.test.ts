import { describe, expect, test } from "vitest";
import { submitGradeEntrySchema } from "../schemas";
import { computePreviewTotal, parseMarkInput } from "../utils";

describe("Module 8 Frontend Helpers & Validation", () => {
  test("parseMarkInput handles blank, zero, and decimal inputs", () => {
    expect(parseMarkInput("")).toBeNull();
    expect(parseMarkInput("   ")).toBeNull();
    expect(parseMarkInput("0")).toBe(0);
    expect(parseMarkInput("27.5")).toBe(27.5);
    expect(Number.isNaN(parseMarkInput("abc"))).toBe(true);
  });

  test("computePreviewTotal calculates 30/30/20/20 sum and returns null when incomplete", () => {
    expect(
      computePreviewTotal({
        studentId: "s1",
        expectedVersion: 1,
        status: "DRAFT",
        documentationMark: "28",
        implementationMark: "27.5",
        proposalMark: "18",
        individualMark: "19.5",
        comments: "",
      }),
    ).toBe(93);

    expect(
      computePreviewTotal({
        studentId: "s1",
        expectedVersion: 1,
        status: "DRAFT",
        documentationMark: "28",
        implementationMark: "",
        proposalMark: "18",
        individualMark: "19.5",
        comments: "",
      }),
    ).toBeNull();
  });

  test("submitGradeEntrySchema rejects marks exceeding component maxima", () => {
    const valid = submitGradeEntrySchema.safeParse({
      studentId: "11111111-1111-4111-8111-111111111111",
      documentationMark: 30,
      implementationMark: 30,
      proposalMark: 20,
      individualMark: 20,
    });
    expect(valid.success).toBe(true);

    const invalid = submitGradeEntrySchema.safeParse({
      studentId: "11111111-1111-4111-8111-111111111111",
      documentationMark: 31,
      implementationMark: 25,
      proposalMark: 18,
      individualMark: 19,
    });
    expect(invalid.success).toBe(false);
  });
});
