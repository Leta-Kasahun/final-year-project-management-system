import type { Request, Response } from "express";
import { BadRequestError, UnauthorizedError } from "../../../shared/exceptions/index.js";
import { asyncHandler } from "../../../shared/utils/index.js";
import { appealQueryService } from "../services/appeal-query.service.js";
import { appealSubmissionService } from "../services/appeal-submission.service.js";
import { appealWorkflowService } from "../services/appeal-workflow.service.js";
import type { AppealActor } from "../types/appeal.types.js";
import {
  advisorClarificationBodySchema,
  appealDocumentParamsSchema,
  appealIdParamsSchema,
  assignCommitteeBodySchema,
  assignIndependentReviewerBodySchema,
  closeAppealBodySchema,
  componentDecisionsBodySchema,
  finalizeDecisionBodySchema,
  infoResponseBodySchema,
  internalNotesBodySchema,
  listAppealsQuerySchema,
  reopenAppealBodySchema,
  requestInfoBodySchema,
  requestRereviewBodySchema,
  submitAppealBodySchema,
  submitReviewBodySchema,
} from "../schemas/appeal.schema.js";

function getActor(req: Request): AppealActor {
  if (!req.user) {
    throw new UnauthorizedError("Authentication required");
  }
  return { userId: req.user.id, role: req.user.role };
}

export const appealController = {
  listEligibleResults: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const items = await appealSubmissionService.listEligibleResults(actor.userId);
    res.status(200).json({ data: items });
  }),

  listMine: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const query = listAppealsQuerySchema.parse(req.query);
    const data = await appealQueryService.listStudentAppeals(actor, query);
    res.status(200).json({ data });
  }),

  submit: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const body = submitAppealBodySchema.parse(req.body);
    const appeal = await appealSubmissionService.submitAppeal(actor, body);
    res.status(201).json({ data: appeal });
  }),

  uploadDocuments: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const files = Array.isArray(req.files) ? req.files : req.file ? [req.file] : [];
    if (files.length === 0) {
      throw new BadRequestError("At least one supporting document file is required.");
    }
    const appeal = await appealSubmissionService.uploadDocuments(actor, appealId, files);
    res.status(201).json({ data: appeal });
  }),

  submitInfoResponse: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = infoResponseBodySchema.parse(req.body);
    const appeal = await appealSubmissionService.submitInfoResponse(
      actor,
      appealId,
      body.response,
    );
    res.status(200).json({ data: appeal });
  }),

  downloadDocument: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId, documentId } = appealDocumentParamsSchema.parse(req.params);
    const file = await appealSubmissionService.resolveAuthorizedDocument(
      actor,
      appealId,
      documentId,
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", file.mimeType);
    res.download(file.absolutePath, file.originalName);
  }),

  getDetail: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const data = await appealQueryService.getAppealDetail(actor, appealId);
    res.status(200).json({ data });
  }),

  listDepartment: asyncHandler(async (req: Request, res: Response) => {
    const query = listAppealsQuerySchema.parse(req.query);
    const data = await appealQueryService.listDepartmentAppeals(query);
    res.status(200).json({ data });
  }),

  listAssigned: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const query = listAppealsQuerySchema.parse(req.query);
    const data = await appealQueryService.listAssignedAppeals(actor, query);
    res.status(200).json({ data });
  }),

  listAdvisorDisputes: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const query = listAppealsQuerySchema.parse(req.query);
    const data = await appealQueryService.listAdvisorDisputes(actor, query);
    res.status(200).json({ data });
  }),

  listCommittees: asyncHandler(async (_req: Request, res: Response) => {
    const data = await appealQueryService.listCommittees();
    res.status(200).json({ data });
  }),

  listIndependentReviewers: asyncHandler(async (_req: Request, res: Response) => {
    const data = await appealQueryService.listIndependentReviewers();
    res.status(200).json({ data });
  }),

  requestInfo: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = requestInfoBodySchema.parse(req.body);
    const data = await appealWorkflowService.requestAdditionalInfo(
      actor,
      appealId,
      body.message,
    );
    res.status(200).json({ data });
  }),

  assignCommittee: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = assignCommitteeBodySchema.parse(req.body);
    const data = await appealWorkflowService.assignCommittee(
      actor,
      appealId,
      body.committeeUserId,
      body.reason,
    );
    res.status(200).json({ data });
  }),

  requestRereview: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = requestRereviewBodySchema.parse(req.body);
    const data = await appealWorkflowService.requestAnotherReview(
      actor,
      appealId,
      body.reason,
    );
    res.status(200).json({ data });
  }),

  assignIndependentReviewer: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = assignIndependentReviewerBodySchema.parse(req.body);
    const data = await appealWorkflowService.assignIndependentReviewer(
      actor,
      appealId,
      body.reviewerUserId,
      body.reason,
    );
    res.status(200).json({ data });
  }),

  saveInternalNotes: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = internalNotesBodySchema.parse(req.body);
    const data = await appealWorkflowService.saveInternalNotes(
      actor,
      appealId,
      body.notes,
    );
    res.status(200).json({ data });
  }),

  submitAdvisorClarification: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = advisorClarificationBodySchema.parse(req.body);
    const data = await appealWorkflowService.submitAdvisorClarification(
      actor,
      appealId,
      body.clarification,
    );
    res.status(200).json({ data });
  }),

  submitReview: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = submitReviewBodySchema.parse(req.body);
    const data = await appealWorkflowService.submitCommitteeReview(
      actor,
      appealId,
      body,
    );
    res.status(201).json({ data });
  }),

  recordComponentDecisions: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = componentDecisionsBodySchema.parse(req.body);
    const data = await appealWorkflowService.recordComponentDecisions(
      actor,
      appealId,
      body.decisions,
    );
    res.status(200).json({ data });
  }),

  finalizeDecision: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = finalizeDecisionBodySchema.parse(req.body);
    const data = await appealWorkflowService.finalizeDecision(
      actor,
      appealId,
      body.explanation,
    );
    res.status(200).json({ data });
  }),

  retryCorrection: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const data = await appealWorkflowService.executeModule10Correction(
      actor,
      appealId,
    );
    res.status(200).json({ data });
  }),

  closeAppeal: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = closeAppealBodySchema.parse(req.body);
    const data = await appealWorkflowService.closeAppeal(
      actor,
      appealId,
      body.reason,
    );
    res.status(200).json({ data });
  }),

  reopenAppeal: asyncHandler(async (req: Request, res: Response) => {
    const actor = getActor(req);
    const { appealId } = appealIdParamsSchema.parse(req.params);
    const body = reopenAppealBodySchema.parse(req.body);
    const data = await appealWorkflowService.reopenAppeal(
      actor,
      appealId,
      body.reason,
    );
    res.status(200).json({ data });
  }),
};
