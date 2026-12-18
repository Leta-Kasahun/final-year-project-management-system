import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  proposalUpload,
  requireFirstLoginComplete,
  validate,
} from "../../../middlewares/index.js";
import { proposalController } from "../controllers/index.js";
import {
  deleteProposalSchema,
  getProposalByIdSchema,
  getProposalHistorySchema,
  getProposalReviewsSchema,
  getProposalVersionsSchema,
  getVersionFileSchema,
  listProposalsSchema,
  submitDraftSchema,
  submitProposalSchema,
  submitReviewSchema,
  submitRevisionSchema,
  updateProposalFileSchema,
} from "../schemas/index.js";

const ALL_PROPOSAL_READ_ROLES = [
  UserRole.STUDENT,
  UserRole.PROPOSAL_COMMITTEE,
  UserRole.ADVISOR,
  UserRole.DEPARTMENT_HEAD,
  UserRole.SUPER_ADMIN,
] as const;

export const proposalRouter = Router();

proposalRouter.use(authenticate, requireFirstLoginComplete);

proposalRouter.get(
  "/prerequisites",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  proposalController.getMyPrerequisites,
);

proposalRouter.get(
  "/versions/:versionId/file",
  authorize(...ALL_PROPOSAL_READ_ROLES),
  validate(getVersionFileSchema),
  proposalController.downloadVersionFile,
);

proposalRouter.post(
  "/",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  proposalUpload.single("document"),
  validate(submitProposalSchema),
  proposalController.submitProposal,
);

proposalRouter.get(
  "/",
  authorize(...ALL_PROPOSAL_READ_ROLES),
  validate(listProposalsSchema),
  proposalController.listProposals,
);

proposalRouter.get(
  "/:id",
  authorize(...ALL_PROPOSAL_READ_ROLES),
  validate(getProposalByIdSchema),
  proposalController.getProposalById,
);

proposalRouter.put(
  "/:id/document",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  proposalUpload.single("document"),
  validate(updateProposalFileSchema),
  proposalController.updateProposalFile,
);

proposalRouter.post(
  "/:id/submit",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  validate(submitDraftSchema),
  proposalController.submitDraft,
);

proposalRouter.delete(
  "/:id",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  validate(deleteProposalSchema),
  proposalController.softDeleteProposal,
);

proposalRouter.post(
  "/:id/versions",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  proposalUpload.single("document"),
  validate(submitRevisionSchema),
  proposalController.submitRevision,
);

proposalRouter.post(
  "/:id/reviews",
  authorize(
    UserRole.PROPOSAL_COMMITTEE,
    UserRole.ADVISOR,
    UserRole.SUPER_ADMIN,
  ),
  validate(submitReviewSchema),
  proposalController.submitReview,
);

proposalRouter.get(
  "/:id/versions",
  authorize(...ALL_PROPOSAL_READ_ROLES),
  validate(getProposalVersionsSchema),
  proposalController.getProposalVersions,
);

proposalRouter.get(
  "/:id/reviews",
  authorize(...ALL_PROPOSAL_READ_ROLES),
  validate(getProposalReviewsSchema),
  proposalController.getProposalReviews,
);

proposalRouter.get(
  "/:id/history",
  authorize(...ALL_PROPOSAL_READ_ROLES),
  validate(getProposalHistorySchema),
  proposalController.getProposalHistory,
);
