import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  validate,
} from "../../../middlewares/index.js";
import { createResultController } from "../controllers/result.controller.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import {
  finalizeResultBodySchema,
  ingestResultsBodySchema,
  listResultCyclesQuerySchema,
  listResultsQuerySchema,
  publishBatchBodySchema,
  publishResultBodySchema,
  resultHistoryQuerySchema,
  resultIdParamsSchema,
  studentResultsQuerySchema,
  updateIndividualMarkBodySchema,
} from "../schemas/result-request.schema.js";

import { createAdvisorEvaluationRouter } from "./advisor-evaluation.routes.js";

const AUTHORIZED_RESULT_ROLES: UserRole[] = [
  UserRole.EXAMINER_COMMITTEE,
  UserRole.DEPARTMENT_HEAD,
];

export function createResultRouter(
  repo: IResultRepository,
  options: { isMockMode?: boolean } = {},
): Router {
  const router = Router();
  const controller = createResultController(repo, options);

  router.use(authenticate, requireFirstLoginComplete);

  router.use("/advisor-evaluations", createAdvisorEvaluationRouter());

  router.get(
    "/",
    authorize(...AUTHORIZED_RESULT_ROLES),
    validate({ query: listResultsQuerySchema }),
    controller.listResults,
  );

  router.get(
    "/cycles",
    authorize(...AUTHORIZED_RESULT_ROLES),
    validate({ query: listResultCyclesQuerySchema }),
    controller.listCycles,
  );

  router.get(
    "/me",
    authorize(UserRole.STUDENT),
    validate({ query: studentResultsQuerySchema }),
    controller.getMyPublishedResults,
  );

  router.post(
    "/ingest",
    authorize(...AUTHORIZED_RESULT_ROLES),
    validate({ body: ingestResultsBodySchema }),
    controller.ingestResults,
  );

  router.post(
    "/publish-batch",
    authorize(UserRole.DEPARTMENT_HEAD),
    validate({ body: publishBatchBodySchema }),
    controller.publishBatch,
  );

  router.get(
    "/:resultId",
    authorize(...AUTHORIZED_RESULT_ROLES),
    validate({ params: resultIdParamsSchema }),
    controller.getResultById,
  );

  router.post(
    "/:resultId/validate",
    authorize(...AUTHORIZED_RESULT_ROLES),
    validate({ params: resultIdParamsSchema }),
    controller.validateResult,
  );

  router.patch(
    "/:resultId/individual-mark",
    authorize(UserRole.EXAMINER_COMMITTEE),
    validate({
      params: resultIdParamsSchema,
      body: updateIndividualMarkBodySchema,
    }),
    controller.updateIndividualMark,
  );

  router.post(
    "/:resultId/finalize",
    authorize(UserRole.EXAMINER_COMMITTEE),
    validate({
      params: resultIdParamsSchema,
      body: finalizeResultBodySchema,
    }),
    controller.finalizeResult,
  );

  router.post(
    "/:resultId/publish",
    authorize(UserRole.DEPARTMENT_HEAD),
    validate({
      params: resultIdParamsSchema,
      body: publishResultBodySchema,
    }),
    controller.publishResult,
  );

  router.get(
    "/:resultId/history",
    authorize(...AUTHORIZED_RESULT_ROLES),
    validate({
      params: resultIdParamsSchema,
      query: resultHistoryQuerySchema,
    }),
    controller.getResultHistory,
  );

  return router;
}
