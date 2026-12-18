import { z } from 'zod';
import { ADVISOR_EVALUATION_CRITERIA_MAX } from '../types/advisor-evaluation.types.js';
import { hasAtMostTwoDecimals } from '../services/advisor-evaluation-scoring.util.js';

function criterionScoreSchema(max: number, label: string) {
  return z
    .number({ message: `${label} must be a number` })
    .finite(`${label} must be finite`)
    .min(0, `${label} must be at least 0`)
    .max(max, `${label} must not exceed ${max}`)
    .refine(hasAtMostTwoDecimals, {
      message: `${label} may have at most 2 decimal places`,
    });
}

function nullableCriterionScoreSchema(max: number, label: string) {
  return criterionScoreSchema(max, label).nullable();
}

export const advisorEvaluationGroupParamSchema = z.object({
  groupId: z.string().uuid('groupId must be a valid UUID'),
});

export const saveAdvisorEvaluationDraftSchema = z
  .object({
    expectedVersion: z.number().int().min(0),
    cp6Mark: nullableCriterionScoreSchema(ADVISOR_EVALUATION_CRITERIA_MAX.cp6, 'CP6'),
    students: z
      .array(
        z
          .object({
            studentId: z.string().uuid('studentId must be a valid UUID'),
            cp1Mark: nullableCriterionScoreSchema(ADVISOR_EVALUATION_CRITERIA_MAX.cp1, 'CP1'),
            cp2Mark: nullableCriterionScoreSchema(ADVISOR_EVALUATION_CRITERIA_MAX.cp2, 'CP2'),
            cp3Mark: nullableCriterionScoreSchema(ADVISOR_EVALUATION_CRITERIA_MAX.cp3, 'CP3'),
            cp4Mark: nullableCriterionScoreSchema(ADVISOR_EVALUATION_CRITERIA_MAX.cp4, 'CP4'),
            cp5Mark: nullableCriterionScoreSchema(ADVISOR_EVALUATION_CRITERIA_MAX.cp5, 'CP5'),
          })
          .strict(),
      )
      .refine(
        (rows) => new Set(rows.map((r) => r.studentId)).size === rows.length,
        { message: 'Duplicate studentId entries are not allowed' },
      ),
  })
  .strict();

export const submitAdvisorEvaluationSchema = z
  .object({
    expectedVersion: z.number().int().min(1),
  })
  .strict();

export const approveAdvisorEvaluationSchema = z
  .object({
    expectedVersion: z.number().int().min(1),
  })
  .strict();

export const returnAdvisorEvaluationSchema = z
  .object({
    expectedVersion: z.number().int().min(1),
    reason: z
      .string()
      .trim()
      .min(1, 'Return reason is required')
      .max(1000, 'Return reason must not exceed 1000 characters'),
  })
  .strict();

export const listAdvisorEvaluationsQuerySchema = z.object({
  academicCycleId: z.string().uuid().optional(),
  status: z.enum(['DRAFT', 'SUBMITTED', 'RETURNED', 'APPROVED']).optional(),
  groupId: z.string().uuid().optional(),
  advisorId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
