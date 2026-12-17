import { z } from "zod";

const filterShape = {
  academicCycleId: z.string().uuid().optional(),
  from: z.iso.date().transform((value) => new Date(`${value}T00:00:00.000Z`)).optional(),
  to: z.iso.date().transform((value) => new Date(`${value}T00:00:00.000Z`)).optional(),
};

const academicCycleShape = {
  academicCycleId: z.string().uuid().optional(),
};

function validateDateRange(
  query: { from?: Date | undefined; to?: Date | undefined },
  ctx: z.RefinementCtx,
) {
  if (query.from && query.to && query.from > query.to) {
    ctx.addIssue({
      code: "custom",
      path: ["to"],
      message: "'to' must be on or after 'from'",
    });
  }
}

export const reportingFilterSchema = z
  .object(filterShape)
  .strict()
  .superRefine(validateDateRange);

export const paginatedReportingQuerySchema = z
  .object({
    ...filterShape,
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()
  .superRefine(validateDateRange);

export const paginatedAcademicCycleQuerySchema = z.object({
  ...academicCycleShape,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

export const studentPerformanceQuerySchema = z
  .object({
    ...filterShape,
    studentId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()
  .superRefine(validateDateRange);

export const reportExportParamsSchema = z
  .object({
    report: z.enum([
      "department-overview",
      "group-progress",
      "student-performance",
      "advisor-workload",
      "submissions-and-approvals",
    ]),
  })
  .strict();

export const reportExportQuerySchema = z
  .object({
    ...filterShape,
    format: z.enum(["csv", "xlsx"]).default("xlsx"),
  })
  .strict()
  .superRefine(validateDateRange);
