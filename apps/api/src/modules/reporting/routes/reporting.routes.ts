import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  validate,
} from "../../../middlewares/index.js";
import { reportingController } from "../controllers/reporting.controller.js";
import {
  paginatedAcademicCycleQuerySchema,
  paginatedReportingQuerySchema,
  reportExportParamsSchema,
  reportExportQuerySchema,
  reportingFilterSchema,
  studentPerformanceQuerySchema,
} from "../schemas/reporting.schema.js";

export const reportingRouter = Router();

reportingRouter.use(authenticate, requireFirstLoginComplete);

reportingRouter.get(
  "/academic-cycles",
  authorize(
    UserRole.SUPER_ADMIN,
    UserRole.DEPARTMENT_HEAD,
    UserRole.ADVISOR,
    UserRole.STUDENT,
    UserRole.EXAMINER_COMMITTEE,
    UserRole.PROPOSAL_COMMITTEE,
  ),
  reportingController.academicCycles,
);

reportingRouter.get(
  "/department-overview",
  authorize(UserRole.SUPER_ADMIN, UserRole.DEPARTMENT_HEAD),
  validate({ query: reportingFilterSchema }),
  reportingController.departmentOverview,
);

reportingRouter.get(
  "/group-progress",
  authorize(UserRole.SUPER_ADMIN, UserRole.DEPARTMENT_HEAD, UserRole.ADVISOR),
  validate({ query: paginatedReportingQuerySchema }),
  reportingController.groupProgress,
);

reportingRouter.get(
  "/student-performance",
  authorize(
    UserRole.SUPER_ADMIN,
    UserRole.DEPARTMENT_HEAD,
    UserRole.ADVISOR,
    UserRole.STUDENT,
  ),
  validate({ query: studentPerformanceQuerySchema }),
  reportingController.studentPerformance,
);

reportingRouter.get(
  "/advisor-workload",
  authorize(UserRole.SUPER_ADMIN, UserRole.DEPARTMENT_HEAD, UserRole.ADVISOR),
  validate({ query: paginatedAcademicCycleQuerySchema }),
  reportingController.advisorWorkload,
);

reportingRouter.get(
  "/submissions-and-approvals",
  authorize(
    UserRole.SUPER_ADMIN,
    UserRole.DEPARTMENT_HEAD,
    UserRole.EXAMINER_COMMITTEE,
    UserRole.PROPOSAL_COMMITTEE,
  ),
  validate({ query: reportingFilterSchema }),
  reportingController.submissionApprovalStats,
);

reportingRouter.get(
  "/:report/export",
  authorize(
    UserRole.SUPER_ADMIN,
    UserRole.DEPARTMENT_HEAD,
    UserRole.ADVISOR,
    UserRole.STUDENT,
    UserRole.EXAMINER_COMMITTEE,
    UserRole.PROPOSAL_COMMITTEE,
  ),
  validate({ params: reportExportParamsSchema, query: reportExportQuerySchema }),
  reportingController.exportReport,
);
