import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  validate,
} from "../../../middlewares/index.js";
import { supervisionController } from "../controllers/index.js";
import {
  createAdvisorFeedbackBodySchema,
  createWeeklyReportBodySchema,
  listWeeklyReportsQuerySchema,
  reviewWeeklyReportBodySchema,
  saveEvaluationsBodySchema,
  updateWeeklyReportBodySchema,
} from "../schemas/index.js";

export const supervisionRouter = Router();

supervisionRouter.use(authenticate, requireFirstLoginComplete);

supervisionRouter.get(
  "/config",
  authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  supervisionController.getConfig,
);

supervisionRouter.get(
  "/overview",
  authorize(UserRole.ADVISOR),
  supervisionController.getAdvisorOverview,
);

supervisionRouter.get(
  "/department/overview",
  authorize(UserRole.DEPARTMENT_HEAD),
  supervisionController.getDepartmentOverview,
);

supervisionRouter.get(
  "/groups/:groupId",
  authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  supervisionController.getGroupDetail,
);

supervisionRouter.get(
  "/reports",
  authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  validate({ query: listWeeklyReportsQuerySchema }),
  supervisionController.listReports,
);

supervisionRouter.post(
  "/reports",
  authorize(UserRole.ADVISOR),
  validate({ body: createWeeklyReportBodySchema }),
  supervisionController.createReport,
);

supervisionRouter.get(
  "/reports/:reportId",
  authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  supervisionController.getReportById,
);

supervisionRouter.patch(
  "/reports/:reportId",
  authorize(UserRole.ADVISOR),
  validate({ body: updateWeeklyReportBodySchema }),
  supervisionController.updateReport,
);

supervisionRouter.post(
  "/reports/:reportId/submit",
  authorize(UserRole.ADVISOR),
  supervisionController.submitReport,
);

supervisionRouter.post(
  "/reports/:reportId/review",
  authorize(UserRole.DEPARTMENT_HEAD),
  validate({ body: reviewWeeklyReportBodySchema }),
  supervisionController.reviewReport,
);

supervisionRouter.put(
  "/reports/:reportId/evaluations",
  authorize(UserRole.ADVISOR),
  validate({ body: saveEvaluationsBodySchema }),
  supervisionController.saveEvaluations,
);

supervisionRouter.get(
  "/feedback",
  authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  supervisionController.listFeedback,
);

supervisionRouter.post(
  "/feedback",
  authorize(UserRole.ADVISOR),
  validate({ body: createAdvisorFeedbackBodySchema }),
  supervisionController.createFeedback,
);
