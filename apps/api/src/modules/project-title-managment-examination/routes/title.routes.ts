import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  titlePdfUpload,
  validate,
} from "../../../middlewares/index.js";
import { titleController } from "../controllers/index.js";
import {
  groupIdParamsSchema,
  listTitleRoundsQuerySchema,
  monitoringQuerySchema,
  myGroupTitlesQuerySchema,
  roundIdParamsSchema,
  saveTitleDraftBodySchema,
  slotUploadParamsSchema,
  submitDecisionBodySchema,
  titleIdParamsSchema,
} from "../schemas/index.js";

export const titleRouter = Router();

titleRouter.use(authenticate, requireFirstLoginComplete);

titleRouter.get(
  "/my-group",
  authorize(UserRole.STUDENT),
  validate({ query: myGroupTitlesQuerySchema }),
  titleController.getMyGroup,
);

titleRouter.post(
  "/rounds/draft",
  authorize(UserRole.STUDENT),
  validate({ body: saveTitleDraftBodySchema }),
  titleController.saveDraft,
);

titleRouter.put(
  "/rounds/:roundId/slots/:slotIndex/file",
  authorize(UserRole.STUDENT),
  validate({ params: slotUploadParamsSchema }),
  titlePdfUpload.single("file"),
  titleController.uploadSlotFile,
);

titleRouter.post(
  "/rounds/:roundId/submit",
  authorize(UserRole.STUDENT),
  validate({ params: roundIdParamsSchema }),
  titleController.submitRound,
);

titleRouter.get(
  "/rounds",
  authorize(UserRole.EXAMINER_COMMITTEE),
  validate({ query: listTitleRoundsQuerySchema }),
  titleController.listRounds,
);

titleRouter.get(
  "/rounds/:roundId",
  authorize(
    UserRole.EXAMINER_COMMITTEE,
    UserRole.DEPARTMENT_HEAD,
    UserRole.STUDENT,
    UserRole.ADVISOR,
  ),
  validate({ params: roundIdParamsSchema }),
  titleController.getRoundById,
);

titleRouter.patch(
  "/rounds/:roundId/start-review",
  authorize(UserRole.EXAMINER_COMMITTEE),
  validate({ params: roundIdParamsSchema }),
  titleController.startReview,
);

titleRouter.post(
  "/rounds/:roundId/decision",
  authorize(UserRole.EXAMINER_COMMITTEE),
  validate({ params: roundIdParamsSchema, body: submitDecisionBodySchema }),
  titleController.recordDecision,
);

titleRouter.get(
  "/monitoring",
  authorize(UserRole.DEPARTMENT_HEAD),
  validate({ query: monitoringQuerySchema }),
  titleController.listMonitoring,
);

titleRouter.get(
  "/groups/:groupId/approved",
  authorize(
    UserRole.STUDENT,
    UserRole.ADVISOR,
    UserRole.DEPARTMENT_HEAD,
    UserRole.EXAMINER_COMMITTEE,
    UserRole.PROPOSAL_COMMITTEE,
  ),
  validate({ params: groupIdParamsSchema }),
  titleController.getApprovedTitle,
);

titleRouter.get(
  "/files/:titleId",
  authorize(
    UserRole.STUDENT,
    UserRole.ADVISOR,
    UserRole.DEPARTMENT_HEAD,
    UserRole.EXAMINER_COMMITTEE,
    UserRole.PROPOSAL_COMMITTEE,
  ),
  validate({ params: titleIdParamsSchema }),
  titleController.downloadFile,
);
