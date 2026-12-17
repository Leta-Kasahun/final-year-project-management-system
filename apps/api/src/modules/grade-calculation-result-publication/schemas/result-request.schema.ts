import { z } from "zod";
import { GRADING_LIMITS } from "../constants/grading.constants.js";
import { RESULT_STATUS } from "../types/result.types.js";

const safeIdSchema = z
  .string()
  .trim()
  .min(1, "Identifier is required")
  .max(100, "Identifier is too long")
  .regex(/^[a-zA-Z0-9_-]+$/, "Identifier contains invalid characters");

const positiveIntQuerySchema = (defaultVal: number, maxVal: number) =>
  z
    .union([z.string(), z.number()])
    .optional()
    .transform((val, ctx) => {
      if (val === undefined) return defaultVal;
      const str = typeof val === "number" ? String(val) : val.trim();
      if (!/^\d+$/.test(str)) {
        ctx.addIssue({
          code: "custom",
          message: "Must be a positive integer",
        });
        return z.NEVER;
      }
      const num = Number(str);
      if (num < 1 || num > maxVal) {
        ctx.addIssue({
          code: "custom",
          message: `Must be between 1 and ${maxVal}`,
        });
        return z.NEVER;
      }
      return num;
    });

export const resultIdParamsSchema = z.object({
  resultId: safeIdSchema,
});

const optionalBooleanQuerySchema = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .optional()
  .transform((val) => (val === true || val === "true"));

export const listResultsQuerySchema = z.object({
  page: positiveIntQuerySchema(1, 1000),
  limit: positiveIntQuerySchema(10, 100),
  search: z.string().trim().max(100).optional(),
  status: z
    .enum([
      RESULT_STATUS.DRAFT,
      RESULT_STATUS.FINALIZED,
      RESULT_STATUS.PUBLISHED,
    ])
    .optional(),
  academicCycleId: safeIdSchema.optional(),
  useActiveCycle: optionalBooleanQuerySchema,
  groupId: safeIdSchema.optional(),
});

export const listResultCyclesQuerySchema = z
  .object({
    academicCycleId: safeIdSchema.optional(),
  })
  .strict();

export const resultHistoryQuerySchema = z.object({
  page: positiveIntQuerySchema(1, 1000),
  limit: positiveIntQuerySchema(20, 100),
});

export const updateIndividualMarkBodySchema = z
  .object({
    individualMark: z
      .number({
        error: (issue) =>
          issue.input === undefined || issue.input === null
            ? "Individual mark is required"
            : "Individual mark must be a valid finite number",
      })
      .finite("Individual mark must be a finite number")
      .min(
        GRADING_LIMITS.MIN_MARK,
        `Individual mark must be at least ${GRADING_LIMITS.MIN_MARK}`,
      )
      .max(
        GRADING_LIMITS.INDIVIDUAL_MAX,
        `Individual mark cannot exceed ${GRADING_LIMITS.INDIVIDUAL_MAX}`,
      ),
    expectedVersion: z
      .number()
      .int("expectedVersion must be an integer")
      .positive("expectedVersion must be a positive integer"),
  })
  .strict();

export const finalizeResultBodySchema = z
  .object({
    expectedVersion: z
      .number()
      .int("expectedVersion must be an integer")
      .positive("expectedVersion must be a positive integer"),
  })
  .strict();

export const publishResultBodySchema = finalizeResultBodySchema;

export const publishBatchBodySchema = z
  .object({
    defenseRecordId: safeIdSchema.optional(),
    groupId: safeIdSchema.optional(),
    items: z
      .array(
        z
          .object({
            resultId: safeIdSchema,
            expectedVersion: z
              .number()
              .int("expectedVersion must be an integer")
              .positive("expectedVersion must be a positive integer"),
          })
          .strict(),
      )
      .min(1, "Select at least one finalized result to publish")
      .max(100, "Cannot publish more than 100 results in a single batch")
      .refine(
        (items) => new Set(items.map((item) => item.resultId)).size === items.length,
        { message: "Duplicate resultId entries are not allowed in a batch" },
      ),
  })
  .strict()
  .refine(
    (body) => body.defenseRecordId !== undefined || body.groupId !== undefined,
    {
      message:
        "Provide defenseRecordId or groupId to define batch publication scope",
    },
  );

export const ingestResultsBodySchema = z
  .object({
    academicCycleId: safeIdSchema.optional(),
    groupId: safeIdSchema.optional(),
    defenseRecordId: safeIdSchema.optional(),
  })
  .strict()
  .optional()
  .default({});

export const studentResultsQuerySchema = z
  .object({
    page: positiveIntQuerySchema(1, 1000),
    limit: positiveIntQuerySchema(10, 100),
  })
  .strict();
