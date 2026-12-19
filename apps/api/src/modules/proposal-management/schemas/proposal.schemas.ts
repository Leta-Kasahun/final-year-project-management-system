import { z } from "zod";

const proposalIdParams = z.object({
  id: z.string().uuid(),
});

export const submitProposalSchema = {
  body: z.object({
    approvedTitleId: z.string().uuid().optional(),
    submitMode: z.enum(["DRAFT", "SUBMIT"]).default("SUBMIT"),
  }),
};

export const updateProposalFileSchema = {
  params: proposalIdParams,
};

export const submitDraftSchema = {
  params: proposalIdParams,
};

export const deleteProposalSchema = {
  params: proposalIdParams,
};

export const submitRevisionSchema = {
  params: proposalIdParams,
};

export const submitReviewSchema = {
  params: proposalIdParams,
  body: z.object({
    versionId: z.string().uuid(),
    decision: z.enum(["APPROVE", "REJECT", "REQUEST_REVISION"]),
    comments: z.string().trim().max(2000).optional(),
    requiredCorrections: z.string().trim().max(2000).optional(),
  }),
};

export const getProposalByIdSchema = {
  params: proposalIdParams,
};

export const getVersionFileSchema = {
  params: z.object({
    versionId: z.string().uuid(),
  }),
};

export const listProposalsSchema = {
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    status: z
      .enum([
        "DRAFT",
        "PENDING_REVIEW",
        "REVISION_REQUESTED",
        "APPROVED",
        "REJECTED",
      ])
      .optional(),
    studentId: z.string().uuid().optional(),
    search: z.string().trim().max(100).optional(),
    sortBy: z
      .enum(["submittedAt", "lastReviewedAt", "approvedAt"])
      .default("submittedAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  }),
};

export const getProposalVersionsSchema = {
  params: proposalIdParams,
};

export const getProposalReviewsSchema = {
  params: proposalIdParams,
};

export const getProposalHistorySchema = {
  params: proposalIdParams,
};
