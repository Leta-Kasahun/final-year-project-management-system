import type { UserRole } from "../../../generated/prisma/client.js";
import type {
  paginatedAcademicCycleQuerySchema,
  paginatedReportingQuerySchema,
  reportExportParamsSchema,
  reportExportQuerySchema,
  reportingFilterSchema,
  studentPerformanceQuerySchema,
} from "../schemas/reporting.schema.js";
import type { z } from "zod";

export type ReportingFilter = z.infer<typeof reportingFilterSchema>;
export type PaginatedReportingQuery = z.infer<
  typeof paginatedReportingQuerySchema
>;
export type PaginatedAcademicCycleQuery = z.infer<
  typeof paginatedAcademicCycleQuerySchema
>;
export type StudentPerformanceQuery = z.infer<
  typeof studentPerformanceQuerySchema
>;
export type ReportExportType = z.infer<
  typeof reportExportParamsSchema
>["report"];
export type ReportExportQuery = z.infer<typeof reportExportQuerySchema>;

export interface ReportingActor {
  id: string;
  role: UserRole;
}
