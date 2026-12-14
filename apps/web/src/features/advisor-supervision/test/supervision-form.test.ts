import { describe, expect, test } from "vitest";
import {
  MAX_REPORTING_WEEK,
  validateReportDraft,
} from "../utils/report-form.util";

const valid = {
  groupId: "group-1",
  reportingWeek: "3",
  periodStart: "2026-03-01",
  periodEnd: "2026-03-07",
};

describe("Supervision report form validation", () => {
  test("accepts a complete period within the reporting week range", () => {
    expect(validateReportDraft(valid)).toBeNull();
    expect(
      validateReportDraft({
        ...valid,
        reportingWeek: String(MAX_REPORTING_WEEK),
      }),
    ).toBeNull();
  });

  test("requires a project group", () => {
    expect(validateReportDraft({ ...valid, groupId: "" })).toBe(
      "Please select a project group.",
    );
  });

  test("rejects weeks outside 1 to 52, including fractional values", () => {
    for (const reportingWeek of ["0", "53", "2.5", "", "abc"]) {
      expect(validateReportDraft({ ...valid, reportingWeek })).toBe(
        `Reporting week must be between 1 and ${MAX_REPORTING_WEEK}.`,
      );
    }
  });

  test("rejects a period whose start is after its end", () => {
    expect(
      validateReportDraft({
        ...valid,
        periodStart: "2026-03-08",
        periodEnd: "2026-03-01",
      }),
    ).toBe("Period start cannot be after period end.");
  });

  test("allows open-ended periods", () => {
    expect(validateReportDraft({ ...valid, periodStart: "" })).toBeNull();
    expect(validateReportDraft({ ...valid, periodEnd: "" })).toBeNull();
  });
});
