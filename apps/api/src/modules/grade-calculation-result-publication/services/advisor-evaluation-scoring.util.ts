import { ADVISOR_EVALUATION_CRITERIA_MAX } from '../types/advisor-evaluation.types.js';

export function hasAtMostTwoDecimals(value: number): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-9;
}

export function toCents(value: number): number {
  if (!Number.isFinite(value) || !hasAtMostTwoDecimals(value)) {
    throw new Error(`Invalid decimal precision: ${value}`);
  }
  return Math.round(value * 100);
}

export function fromCents(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

export function isValidCriterionScore(value: number, max: number): boolean {
  return (
    Number.isFinite(value) &&
    value >= 0 &&
    value <= max &&
    hasAtMostTwoDecimals(value)
  );
}

export function calculateAdvisorIndividualMark(scores: {
  cp1Mark: number;
  cp2Mark: number;
  cp3Mark: number;
  cp4Mark: number;
  cp5Mark: number;
  cp6Mark: number;
}): number {
  const checks: Array<[number, number, string]> = [
    [scores.cp1Mark, ADVISOR_EVALUATION_CRITERIA_MAX.cp1, 'CP1'],
    [scores.cp2Mark, ADVISOR_EVALUATION_CRITERIA_MAX.cp2, 'CP2'],
    [scores.cp3Mark, ADVISOR_EVALUATION_CRITERIA_MAX.cp3, 'CP3'],
    [scores.cp4Mark, ADVISOR_EVALUATION_CRITERIA_MAX.cp4, 'CP4'],
    [scores.cp5Mark, ADVISOR_EVALUATION_CRITERIA_MAX.cp5, 'CP5'],
    [scores.cp6Mark, ADVISOR_EVALUATION_CRITERIA_MAX.cp6, 'CP6'],
  ];

  let totalCents = 0;
  for (const [val, max, label] of checks) {
    if (!isValidCriterionScore(val, max)) {
      throw new Error(`${label} score must be between 0 and ${max} with at most 2 decimal places`);
    }
    totalCents += toCents(val);
  }

  const total = fromCents(totalCents);
  if (total < 0 || total > ADVISOR_EVALUATION_CRITERIA_MAX.total) {
    throw new Error(`Derived Individual mark ${total} exceeds bounds 0..20`);
  }
  return total;
}
