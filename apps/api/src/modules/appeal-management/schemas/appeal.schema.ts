import { z } from "zod";
import { AppealStatus } from "../../../generated/prisma/client.js";

export const submitAppealBodySchema = z.object({
  gradeId: z.string().uuid("Invalid grade ID"),
  componentId: z.string().uuid("Invalid grade component ID").optional(),
  explanation: z.string().trim().min(20).max(5000),
});

export const appealIdParamsSchema = z.object({
  appealId: z.string().uuid("Invalid appeal ID"),
});

export const listAppealsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const appealDecisionBodySchema = z.object({
  outcome: z.string().trim().min(2).max(100),
  explanation: z.string().trim().min(20).max(5000),
});

export const updateAppealStatusBodySchema = z.object({
  status: z.nativeEnum(AppealStatus),
});

export const reviseResultBodySchema = z.object({
  revisedScore: z.number().finite().min(0),
  revisedComments: z.string().trim().max(5000).optional(),
  reason: z.string().trim().min(20).max(5000),
});
