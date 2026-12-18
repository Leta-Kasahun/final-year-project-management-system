import { z } from "zod";
import {
  AdvisorFeedbackType,
  WeeklyProgressAssessment,
  WeeklyReportStatus,
} from "../../../generated/prisma/client.js";

const uuidSchema = z.string().uuid("Invalid ID");

const longTextSchema = z
  .string()
  .trim()
  .min(1, "This field must not be empty")
  .max(5000, "Text cannot exceed 5000 characters");

const optionalLongTextSchema = longTextSchema.optional();

const isoDateSchema = z.iso.datetime({
  message: "Date must be a valid ISO 8601 datetime",
});

export const supervisionGroupParamsSchema = z.object({
  groupId: uuidSchema,
});

export const supervisionReportParamsSchema = z.object({
  reportId: uuidSchema,
});

export const createWeeklyReportBodySchema = z.object({
  groupId: uuidSchema,
  reportingWeek: z.coerce
    .number()
    .int()
    .min(1, "Reporting week must be at least 1")
    .max(52, "Reporting week cannot exceed 52"),
  periodStart: isoDateSchema.optional(),
  periodEnd: isoDateSchema.optional(),
  accomplishments: optionalLongTextSchema,
  incompleteWork: optionalLongTextSchema,
  challenges: optionalLongTextSchema,
  recommendations: optionalLongTextSchema,
  overallAssessment: optionalLongTextSchema,
  overallProgress: z.enum(WeeklyProgressAssessment).optional(),
});

export const updateWeeklyReportBodySchema = z
  .object({
    reportingWeek: z.coerce.number().int().min(1).max(52).optional(),
    periodStart: isoDateSchema.nullable().optional(),
    periodEnd: isoDateSchema.nullable().optional(),
    accomplishments: optionalLongTextSchema,
    incompleteWork: optionalLongTextSchema,
    challenges: optionalLongTextSchema,
    recommendations: optionalLongTextSchema,
    overallAssessment: optionalLongTextSchema,
    overallProgress: z.enum(WeeklyProgressAssessment).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one report field must be provided",
  });

export const studentEvaluationItemSchema = z.object({
  studentId: uuidSchema,
  completedWork: optionalLongTextSchema,
  incompleteWork: optionalLongTextSchema,
  accomplishments: optionalLongTextSchema,
  challenges: optionalLongTextSchema,
  rating: z.coerce.number().int().optional(),
  feedback: longTextSchema,
  comments: optionalLongTextSchema,
});

export const saveEvaluationsBodySchema = z.object({
  evaluations: z
    .array(studentEvaluationItemSchema)
    .min(1, "At least one student evaluation is required")
    .max(20, "Too many student evaluations in one request"),
});

export const reviewWeeklyReportBodySchema = z.object({
  reviewComments: z
    .string()
    .trim()
    .max(5000, "Review comments cannot exceed 5000 characters")
    .optional(),
});

export const listWeeklyReportsQuerySchema = z.object({
  groupId: uuidSchema.optional(),
  advisorUserId: uuidSchema.optional(),
  cycleId: uuidSchema.optional(),
  reportingWeek: z.coerce.number().int().min(1).max(52).optional(),
  status: z.enum(WeeklyReportStatus).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const departmentOverviewQuerySchema = z.object({
  cycleId: uuidSchema.optional(),
  reportingWeek: z.coerce.number().int().min(1).max(52).optional(),
});

export const listAdvisorFeedbackQuerySchema = z.object({
  groupId: uuidSchema.optional(),
  studentId: uuidSchema.optional(),
  weeklyReportId: uuidSchema.optional(),
});

export const createAdvisorFeedbackBodySchema = z.object({
  groupId: uuidSchema,
  studentId: uuidSchema.optional(),
  weeklyReportId: uuidSchema.optional(),
  content: longTextSchema,
  type: z.enum(AdvisorFeedbackType).default(AdvisorFeedbackType.OBSERVATION),
});

export type CreateWeeklyReportInput = z.infer<
  typeof createWeeklyReportBodySchema
>;
export type UpdateWeeklyReportInput = z.infer<
  typeof updateWeeklyReportBodySchema
>;
export type SaveEvaluationsInput = z.infer<typeof saveEvaluationsBodySchema>;
export type ReviewWeeklyReportInput = z.infer<
  typeof reviewWeeklyReportBodySchema
>;
export type ListWeeklyReportsQuery = z.infer<
  typeof listWeeklyReportsQuerySchema
>;
export type DepartmentOverviewQuery = z.infer<
  typeof departmentOverviewQuerySchema
>;
export type ListAdvisorFeedbackQuery = z.infer<
  typeof listAdvisorFeedbackQuerySchema
>;
export type CreateAdvisorFeedbackInput = z.infer<
  typeof createAdvisorFeedbackBodySchema
>;
