import type { Request, Response } from 'express';
import { UserRole } from '../../../generated/prisma/client.js';
import { asyncHandler } from '../../../shared/utils/index.js';
import { listAdvisorEvaluationsQuerySchema } from '../schemas/advisor-evaluation.schema.js';
import type { AdvisorEvaluationService } from '../services/advisor-evaluation.service.js';
import type {
  ApproveAdvisorEvaluationInput,
  ReturnAdvisorEvaluationInput,
  SaveAdvisorEvaluationDraftInput,
  SubmitAdvisorEvaluationInput,
} from '../types/advisor-evaluation.types.js';

export function createAdvisorEvaluationController(service: AdvisorEvaluationService) {
  return {
    listEvaluations: asyncHandler(async (req: Request, res: Response) => {
      const actor = { id: req.user!.id, role: req.user!.role as UserRole };
      const query = listAdvisorEvaluationsQuerySchema.parse(req.query);
      const data = await service.listEvaluations(actor, query);
      res.status(200).json({ success: true, data });
    }),

    getEvaluationByGroup: asyncHandler(async (req: Request, res: Response) => {
      const actor = { id: req.user!.id, role: req.user!.role as UserRole };
      const { groupId } = req.params as { groupId: string };
      const data = await service.getEvaluationByGroup(actor, groupId);
      res.status(200).json({ success: true, data });
    }),

    saveDraft: asyncHandler(async (req: Request, res: Response) => {
      const actor = { id: req.user!.id, role: req.user!.role as UserRole };
      const { groupId } = req.params as { groupId: string };
      const input = req.body as SaveAdvisorEvaluationDraftInput;
      const data = await service.saveDraft(actor, groupId, input);
      res.status(200).json({ success: true, data });
    }),

    submitEvaluation: asyncHandler(async (req: Request, res: Response) => {
      const actor = { id: req.user!.id, role: req.user!.role as UserRole };
      const { groupId } = req.params as { groupId: string };
      const input = req.body as SubmitAdvisorEvaluationInput;
      const data = await service.submitEvaluation(actor, groupId, input);
      res.status(200).json({ success: true, data });
    }),

    approveEvaluation: asyncHandler(async (req: Request, res: Response) => {
      const actor = { id: req.user!.id, role: req.user!.role as UserRole };
      const { groupId } = req.params as { groupId: string };
      const input = req.body as ApproveAdvisorEvaluationInput;
      const data = await service.approveEvaluation(actor, groupId, input);
      res.status(200).json({ success: true, data });
    }),

    returnEvaluation: asyncHandler(async (req: Request, res: Response) => {
      const actor = { id: req.user!.id, role: req.user!.role as UserRole };
      const { groupId } = req.params as { groupId: string };
      const input = req.body as ReturnAdvisorEvaluationInput;
      const data = await service.returnEvaluation(actor, groupId, input);
      res.status(200).json({ success: true, data });
    }),

    listHistory: asyncHandler(async (req: Request, res: Response) => {
      const actor = { id: req.user!.id, role: req.user!.role as UserRole };
      const { groupId } = req.params as { groupId: string };
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 20);
      const data = await service.listHistory(actor, groupId, page, limit);
      res.status(200).json({ success: true, data });
    }),
  };
}
