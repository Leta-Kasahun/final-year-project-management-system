import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ValidationError } from "../../../shared/exceptions/index.js";
import { calculateFinalGrade } from "./grade-calculation.service.js";

describe("calculateFinalGrade (Module 10 — Phase 2)", () => {
  it("P2-BE-01: calculates total 88 for 25, 28, 17, 18 (FR-M10-05, BR-M10-05)", () => {
    const result = calculateFinalGrade({
      documentation: 25,
      implementation: 28,
      proposal: 17,
      individual: 18,
    });
    assert.deepEqual(result, {
      documentation: 25,
      implementation: 28,
      proposal: 17,
      individual: 18,
      total: 88,
    });
  });

  it("P2-BE-02: accepts all marks equal to zero and returns total 0 (FR-M10-06, BR-M10-07)", () => {
    const result = calculateFinalGrade({
      documentation: 0,
      implementation: 0,
      proposal: 0,
      individual: 0,
    });
    assert.equal(result.total, 0);
  });

  it("P2-BE-03: accepts all maximum marks and returns total 100 (FR-M10-01..05, BR-M10-06)", () => {
    const result = calculateFinalGrade({
      documentation: 30,
      implementation: 30,
      proposal: 20,
      individual: 20,
    });
    assert.equal(result.total, 100);
  });

  it("P2-BE-04: accepts documentation equal to 30 (FR-M10-01, BR-M10-01)", () => {
    const result = calculateFinalGrade({
      documentation: 30,
      implementation: 0,
      proposal: 0,
      individual: 0,
    });
    assert.equal(result.documentation, 30);
    assert.equal(result.total, 30);
  });

  it("P2-BE-05: rejects documentation exceeding 30 (FR-M10-01, BR-M10-09)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 30.5,
          implementation: 20,
          proposal: 15,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-06: rejects implementation exceeding 30 (FR-M10-02, BR-M10-09)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 20,
          implementation: 31,
          proposal: 15,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-07: rejects proposal exceeding 20 (FR-M10-03, BR-M10-09)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 20,
          implementation: 20,
          proposal: 21,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-08: rejects individual exceeding 20 (FR-M10-04, BR-M10-09)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 20,
          implementation: 20,
          proposal: 15,
          individual: 20.1,
        }),
      ValidationError,
    );
  });

  it("P2-BE-09: rejects negative documentation (FR-M10-01, BR-M10-09)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: -1,
          implementation: 20,
          proposal: 15,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-10: rejects negative implementation (FR-M10-02, BR-M10-09)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 20,
          implementation: -0.1,
          proposal: 15,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-11: rejects negative proposal (FR-M10-03, BR-M10-09)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 20,
          implementation: 20,
          proposal: -5,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-12: rejects negative individual (FR-M10-04, BR-M10-09)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 20,
          implementation: 20,
          proposal: 15,
          individual: -1,
        }),
      ValidationError,
    );
  });

  it("P2-BE-13: rejects missing component (FR-M10-07, BR-M10-08)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 20,
          implementation: 20,
          proposal: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-14: rejects null component (FR-M10-07, BR-M10-08)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 20,
          implementation: null,
          proposal: 15,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-15: rejects undefined component (FR-M10-07, BR-M10-08)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: 20,
          implementation: 20,
          proposal: undefined,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-16: rejects empty string (FR-M10-07, BR-M10-10)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: "",
          implementation: 20,
          proposal: 15,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-17: rejects invalid numeric string (FR-M10-07, BR-M10-10)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: "25",
          implementation: 20,
          proposal: 15,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-18: rejects NaN (FR-M10-07, BR-M10-10)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: Number.NaN,
          implementation: 20,
          proposal: 15,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-19: rejects Infinity (FR-M10-07, BR-M10-10)", () => {
    assert.throws(
      () =>
        calculateFinalGrade({
          documentation: Number.POSITIVE_INFINITY,
          implementation: 20,
          proposal: 15,
          individual: 15,
        }),
      ValidationError,
    );
  });

  it("P2-BE-20: ignores client-supplied incorrect total and computes authoritative total (FR-M10-05, BR-M10-05)", () => {
    const result = calculateFinalGrade({
      documentation: 10,
      implementation: 10,
      proposal: 10,
      individual: 10,
      total: 100,
    });
    assert.equal(result.total, 40);
  });

  it("P2-BE-21: produces identical results for repeated identical inputs (deterministic)", () => {
    const input = {
      documentation: 22,
      implementation: 24,
      proposal: 16,
      individual: 18,
    };
    assert.deepEqual(calculateFinalGrade(input), calculateFinalGrade(input));
  });

  it("P2-BE-22: does not mutate the original input object", () => {
    const input = Object.freeze({
      documentation: 25,
      implementation: 28,
      proposal: 17,
      individual: 18,
    });
    const result = calculateFinalGrade(input);
    assert.equal(result.total, 88);
    assert.equal("total" in input, false);
  });

  it("P2-BE-23: handles valid provisional decimal values without floating-point artifacts", () => {
    const result = calculateFinalGrade({
      documentation: 20.1,
      implementation: 20.2,
      proposal: 10.3,
      individual: 10.4,
    });
    assert.equal(result.total, 61);
  });

  it("P2-BE-24: strips unexpected input properties cleanly", () => {
    const result = calculateFinalGrade({
      documentation: 20,
      implementation: 20,
      proposal: 15,
      individual: 15,
      unexpectedField: "ignored",
    });
    assert.deepEqual(result, {
      documentation: 20,
      implementation: 20,
      proposal: 15,
      individual: 15,
      total: 70,
    });
  });
});
