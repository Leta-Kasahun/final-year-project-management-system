import { z } from "zod";

const DATE_PARAM_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const optionalDateString = z
  .string()
  .trim()
  .refine(
    (v) => DATE_PARAM_REGEX.test(v) || !Number.isNaN(Date.parse(v)),
    "Invalid date value",
  )
  .optional();

export const auditLogIdParamsSchema = z.object({
  id: z.string().uuid("Invalid audit log ID"),
});

export const auditLogFilterSchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  category: z.enum(["ALL", "SECURITY", "WORKFLOW"]).default("ALL"),
  entityType: z.string().trim().min(1).max(60).optional(),
  action: z.string().trim().min(1).max(80).optional(),
  actorId: z.string().uuid("Invalid actor ID").optional(),
  from: optionalDateString,
  to: optionalDateString,
});

export const listAuditLogsQuerySchema = auditLogFilterSchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["createdAt", "action", "entityType"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuerySchema>;
export type AuditLogFilterQuery = z.infer<typeof auditLogFilterSchema>;
