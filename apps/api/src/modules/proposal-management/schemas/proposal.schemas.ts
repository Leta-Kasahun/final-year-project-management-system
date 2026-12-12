import { z } from "zod";

export const submitProposalSchema = {
  body: z.object({
    approvedTitleId: z.string().uuid().optional(),
  }),
};

export const submitRevisionSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
};

export const submitReviewSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    versionId: z.string().uuid(),
    decision: z.enum(["APPROVE", "REJECT", "REQUEST_REVISION"]),
    comments: z.string().optional(),
    requiredCorrections: z.string().optional(),
  }),
};

export const getProposalByIdSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
};

export const listProposalsSchema = {
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    status: z.enum(["PENDING_REVIEW", "REVISION_REQUESTED", "APPROVED", "REJECTED"]).optional(),
    studentId: z.string().uuid().optional(),
    sortBy: z.enum(["submittedAt", "lastReviewedAt", "approvedAt"]).default("submittedAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  }),
};

export const getProposalVersionsSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
};

export const getProposalReviewsSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
};
