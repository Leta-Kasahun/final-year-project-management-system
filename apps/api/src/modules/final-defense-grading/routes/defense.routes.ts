import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  validate,
} from "../../../middlewares/index.js";
import { defenseController } from "../controllers/index.js";
import {
  createDefenseBodySchema,
  defenseIdParamsSchema,
  listDefensesQuerySchema,
  listEligibleGroupsQuerySchema,
  saveDraftGradesBodySchema,
  submitDefenseGradesBodySchema,
  updateDefenseBodySchema,
} from "../schemas/index.js";

export const defenseRouter = Router();

defenseRouter.use(authenticate, requireFirstLoginComplete);

defenseRouter.get(
  "/eligible-groups",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  validate({ query: listEligibleGroupsQuerySchema }),
  defenseController.listEligibleGroups,
);

defenseRouter.get(
  "/examiners",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  defenseController.listExaminers,
);

defenseRouter.get(
  "/contract/submitted",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  defenseController.listSubmittedContractGrades,
);

defenseRouter.get(
  "/",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  validate({ query: listDefensesQuerySchema }),
  defenseController.listDefenses,
);

defenseRouter.post(
  "/",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  validate({ body: createDefenseBodySchema }),
  defenseController.createDefense,
);

defenseRouter.get(
  "/:defenseId",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  validate({ params: defenseIdParamsSchema }),
  defenseController.getDefenseById,
);

defenseRouter.patch(
  "/:defenseId",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  validate({ params: defenseIdParamsSchema, body: updateDefenseBodySchema }),
  defenseController.updateDefense,
);

defenseRouter.put(
  "/:defenseId/grades",
  authorize(UserRole.EXAMINER_COMMITTEE),
  validate({ params: defenseIdParamsSchema, body: saveDraftGradesBodySchema }),
  defenseController.saveDraftGrades,
);

defenseRouter.post(
  "/:defenseId/grades/submit",
  authorize(UserRole.EXAMINER_COMMITTEE),
  validate({
    params: defenseIdParamsSchema,
    body: submitDefenseGradesBodySchema,
  }),
  defenseController.submitGrades,
);

defenseRouter.get(
  "/:defenseId/history",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  validate({ params: defenseIdParamsSchema }),
  defenseController.getDefenseHistory,
);

defenseRouter.get(
  "/:defenseId/materials/srs",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  validate({ params: defenseIdParamsSchema }),
  defenseController.downloadSrsMaterial,
);

defenseRouter.get(
  "/:defenseId/grading-contract",
  authorize(UserRole.EXAMINER_COMMITTEE, UserRole.DEPARTMENT_HEAD),
  validate({ params: defenseIdParamsSchema }),
  defenseController.getDefenseGradingContract,
);
