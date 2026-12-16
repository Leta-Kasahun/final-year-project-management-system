import { Router } from "express";
import {
  authenticate,
  authorize,
  proposalUpload,
  validate,
} from "../../../middlewares/index.js";
import { proposalController } from "../controllers/index.js";
import {
  getProposalByIdSchema,
  getProposalReviewsSchema,
  getProposalVersionsSchema,
  listProposalsSchema,
  submitProposalSchema,
  submitReviewSchema,
  submitRevisionSchema,
} from "../schemas/index.js";

export const proposalRouter = Router();

proposalRouter.post(
  "/",
  authenticate,
  authorize("STUDENT", "SUPER_ADMIN"),
  proposalUpload.single("document"),
  validate(submitProposalSchema),
  proposalController.submitProposal
);

proposalRouter.get(
  "/",
  authenticate,
  authorize("STUDENT", "PROPOSAL_COMMITTEE", "ADVISOR", "SUPER_ADMIN"),
  validate(listProposalsSchema),
  proposalController.listProposals
);

proposalRouter.get(
  "/:id",
  authenticate,
  authorize("STUDENT", "PROPOSAL_COMMITTEE", "ADVISOR", "SUPER_ADMIN"),
  validate(getProposalByIdSchema),
  proposalController.getProposalById
);

proposalRouter.post(
  "/:id/versions",
  authenticate,
  authorize("STUDENT", "SUPER_ADMIN"),
  proposalUpload.single("document"),
  validate(submitRevisionSchema),
  proposalController.submitRevision
);

proposalRouter.post(
  "/:id/reviews",
  authenticate,
  authorize("PROPOSAL_COMMITTEE", "SUPER_ADMIN"),
  validate(submitReviewSchema),
  proposalController.submitReview
);

proposalRouter.get(
  "/:id/versions",
  authenticate,
  authorize("STUDENT", "PROPOSAL_COMMITTEE", "ADVISOR", "SUPER_ADMIN"),
  validate(getProposalVersionsSchema),
  proposalController.getProposalVersions
);

proposalRouter.get(
  "/:id/reviews",
  authenticate,
  authorize("STUDENT", "PROPOSAL_COMMITTEE", "ADVISOR", "SUPER_ADMIN"),
  validate(getProposalReviewsSchema),
  proposalController.getProposalReviews
);
