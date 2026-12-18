import { describe, expect, it } from 'vitest';
import {
  calculateAdvisorIndividualMark,
  hasAtMostTwoDecimals,
} from './advisor-evaluation-scoring.util.js';
import {
  returnAdvisorEvaluationSchema,
  saveAdvisorEvaluationDraftSchema,
} from '../schemas/advisor-evaluation.schema.js';

describe('Advisor Evaluation Scoring & Validation', () => {
  it('accepts whole numbers and up to 2 decimal places without rounding drift', () => {
    expect(hasAtMostTwoDecimals(0)).toBe(true);
    expect(hasAtMostTwoDecimals(2.5)).toBe(true);
    expect(hasAtMostTwoDecimals(2.75)).toBe(true);
    expect(hasAtMostTwoDecimals(2.755)).toBe(false);

    const total = calculateAdvisorIndividualMark({
      cp1Mark: 2.75,
      cp2Mark: 2.25,
      cp3Mark: 3.5,
      cp4Mark: 3.5,
      cp5Mark: 2.5,
      cp6Mark: 2.5,
    });
    expect(total).toBe(17);
  });

  it('calculates exact maximum 20.00', () => {
    const total = calculateAdvisorIndividualMark({
      cp1Mark: 3,
      cp2Mark: 3,
      cp3Mark: 4,
      cp4Mark: 4,
      cp5Mark: 3,
      cp6Mark: 3,
    });
    expect(total).toBe(20);
  });

  it('rejects negative, over-maximum, >2 decimal places, and non-finite values', () => {
    expect(() =>
      calculateAdvisorIndividualMark({
        cp1Mark: -0.01,
        cp2Mark: 1,
        cp3Mark: 1,
        cp4Mark: 1,
        cp5Mark: 1,
        cp6Mark: 1,
      }),
    ).toThrow();

    expect(() =>
      calculateAdvisorIndividualMark({
        cp1Mark: 3.01,
        cp2Mark: 1,
        cp3Mark: 1,
        cp4Mark: 1,
        cp5Mark: 1,
        cp6Mark: 1,
      }),
    ).toThrow();

    expect(() =>
      calculateAdvisorIndividualMark({
        cp1Mark: 2.755,
        cp2Mark: 1,
        cp3Mark: 1,
        cp4Mark: 1,
        cp5Mark: 1,
        cp6Mark: 1,
      }),
    ).toThrow();

    expect(() =>
      calculateAdvisorIndividualMark({
        cp1Mark: Number.NaN,
        cp2Mark: 1,
        cp3Mark: 1,
        cp4Mark: 1,
        cp5Mark: 1,
        cp6Mark: 1,
      }),
    ).toThrow();
  });

  it('rejects duplicate studentIds in draft schema and empty reason in return schema', () => {
    const dupResult = saveAdvisorEvaluationDraftSchema.safeParse({
      expectedVersion: 0,
      cp6Mark: 2.5,
      students: [
        {
          studentId: '11111111-1111-4111-8111-111111111111',
          cp1Mark: 2,
          cp2Mark: 2,
          cp3Mark: 3,
          cp4Mark: 3,
          cp5Mark: 2,
        },
        {
          studentId: '11111111-1111-4111-8111-111111111111',
          cp1Mark: 2,
          cp2Mark: 2,
          cp3Mark: 3,
          cp4Mark: 3,
          cp5Mark: 2,
        },
      ],
    });
    expect(dupResult.success).toBe(false);

    const emptyReason = returnAdvisorEvaluationSchema.safeParse({
      expectedVersion: 2,
      reason: '   ',
    });
    expect(emptyReason.success).toBe(false);
  });
});
