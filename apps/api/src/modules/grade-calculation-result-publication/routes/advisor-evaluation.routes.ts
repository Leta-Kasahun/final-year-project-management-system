import { Router } from 'express';
import { UserRole } from '../../../generated/prisma/client.js';
import { authorize, validate } from '../../../middlewares/index.js';
import { createAdvisorEvaluationController } from '../controllers/advisor-evaluation.controller.js';
import { PrismaAdvisorEvaluationRepository } from '../repository/prisma-advisor-evaluation.repository.js';
import {
  advisorEvaluationGroupParamSchema,
  approveAdvisorEvaluationSchema,
  listAdvisorEvaluationsQuerySchema,
  returnAdvisorEvaluationSchema,
  saveAdvisorEvaluationDraftSchema,
  submitAdvisorEvaluationSchema,
} from '../schemas/advisor-evaluation.schema.js';
import { AdvisorEvaluationService } from '../services/advisor-evaluation.service.js';

export function createAdvisorEvaluationRouter(): Router {
  const router = Router();
  const repository = new PrismaAdvisorEvaluationRepository();
  const service = new AdvisorEvaluationService(repository);
  const controller = createAdvisorEvaluationController(service);

  router.get(
    '/',
    authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
    validate({ query: listAdvisorEvaluationsQuerySchema }),
    controller.listEvaluations,
  );

  router.get(
    '/review',
    authorize(UserRole.DEPARTMENT_HEAD),
    validate({ query: listAdvisorEvaluationsQuerySchema }),
    controller.listEvaluations,
  );

  router.get(
    '/:groupId',
    authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
    validate({ params: advisorEvaluationGroupParamSchema }),
    controller.getEvaluationByGroup,
  );

  router.put(
    '/:groupId',
    authorize(UserRole.ADVISOR),
    validate({
      params: advisorEvaluationGroupParamSchema,
      body: saveAdvisorEvaluationDraftSchema,
    }),
    controller.saveDraft,
  );

  router.post(
    '/:groupId/submit',
    authorize(UserRole.ADVISOR),
    validate({
      params: advisorEvaluationGroupParamSchema,
      body: submitAdvisorEvaluationSchema,
    }),
    controller.submitEvaluation,
  );

  router.post(
    '/:groupId/approve',
    authorize(UserRole.DEPARTMENT_HEAD),
    validate({
      params: advisorEvaluationGroupParamSchema,
      body: approveAdvisorEvaluationSchema,
    }),
    controller.approveEvaluation,
  );

  router.post(
    '/:groupId/return',
    authorize(UserRole.DEPARTMENT_HEAD),
    validate({
      params: advisorEvaluationGroupParamSchema,
      body: returnAdvisorEvaluationSchema,
    }),
    controller.returnEvaluation,
  );

  router.get(
    '/:groupId/history',
    authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
    validate({ params: advisorEvaluationGroupParamSchema }),
    controller.listHistory,
  );

  return router;
}
