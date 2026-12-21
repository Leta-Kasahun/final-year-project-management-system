import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  appealEvidenceUpload,
  authenticate,
  authorize,
  requireFirstLoginComplete,
} from "../../../middlewares/index.js";
import { appealController } from "../controllers/appeal.controller.js";

export const appealRouter = Router();

appealRouter.use(authenticate, requireFirstLoginComplete);

// Student endpoints
appealRouter.get(
  "/eligible-results",
  authorize(UserRole.STUDENT),
  appealController.listEligibleResults,
);
appealRouter.get(
  "/my",
  authorize(UserRole.STUDENT),
  appealController.listMine,
);
appealRouter.get(
  "/",
  authorize(UserRole.STUDENT),
  appealController.listMine,
);
appealRouter.post(
  "/",
  authorize(UserRole.STUDENT),
  appealController.submit,
);
appealRouter.post(
  "/:appealId/documents",
  authorize(UserRole.STUDENT),
  appealEvidenceUpload.array("files", 5),
  appealController.uploadDocuments,
);
appealRouter.post(
  "/:appealId/info-response",
  authorize(UserRole.STUDENT),
  appealController.submitInfoResponse,
);

// Department Head endpoints
appealRouter.get(
  "/department",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.listDepartment,
);
appealRouter.get(
  "/committees",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.listCommittees,
);
appealRouter.get(
  "/reviewers",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.listIndependentReviewers,
);
appealRouter.post(
  "/:appealId/request-info",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.requestInfo,
);
appealRouter.post(
  "/:appealId/assign-committee",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.assignCommittee,
);
appealRouter.post(
  "/:appealId/request-rereview",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.requestRereview,
);
appealRouter.post(
  "/:appealId/assign-independent-reviewer",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.assignIndependentReviewer,
);
appealRouter.post(
  "/:appealId/internal-notes",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.saveInternalNotes,
);
appealRouter.post(
  "/:appealId/component-decisions",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.recordComponentDecisions,
);
appealRouter.post(
  "/:appealId/finalize-decision",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.finalizeDecision,
);
appealRouter.post(
  "/:appealId/retry-correction",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.retryCorrection,
);
appealRouter.post(
  "/:appealId/close",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.closeAppeal,
);
appealRouter.post(
  "/:appealId/reopen",
  authorize(UserRole.DEPARTMENT_HEAD),
  appealController.reopenAppeal,
);

// Examiner Committee endpoints
appealRouter.get(
  "/assigned",
  authorize(UserRole.EXAMINER_COMMITTEE),
  appealController.listAssigned,
);
appealRouter.post(
  "/:appealId/reviews",
  authorize(UserRole.EXAMINER_COMMITTEE),
  appealController.submitReview,
);

// Advisor endpoints (clarification only, never self-approval)
appealRouter.get(
  "/advisor-disputes",
  authorize(UserRole.ADVISOR),
  appealController.listAdvisorDisputes,
);
appealRouter.post(
  "/:appealId/advisor-clarification",
  authorize(UserRole.ADVISOR),
  appealController.submitAdvisorClarification,
);

// Shared detail & confidential file download (resource-scoped in service)
appealRouter.get(
  "/:appealId/documents/:documentId",
  authorize(
    UserRole.STUDENT,
    UserRole.DEPARTMENT_HEAD,
    UserRole.EXAMINER_COMMITTEE,
    UserRole.ADVISOR,
  ),
  appealController.downloadDocument,
);
appealRouter.get(
  "/:appealId",
  authorize(
    UserRole.STUDENT,
    UserRole.DEPARTMENT_HEAD,
    UserRole.EXAMINER_COMMITTEE,
    UserRole.ADVISOR,
  ),
  appealController.getDetail,
);
