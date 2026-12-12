import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  validate,
} from "../../../middlewares/index.js";
import { taskController } from "../controllers/index.js";
import {
  assignTaskBodySchema,
  createAdvisorFeedbackBodySchema,
  createStudentProgressBodySchema,
  createTaskBodySchema,
  listTasksQuerySchema,
  removeTaskAssignmentParamsSchema,
  taskIdParamsSchema,
  updateTaskBodySchema,
} from "../schemas/index.js";

export const taskRouter = Router();

taskRouter.use(authenticate, requireFirstLoginComplete);

taskRouter.get(
  "/my-groups",
  authorize(UserRole.STUDENT, UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  taskController.getAccessibleGroups,
);

taskRouter.get(
  "/",
  authorize(UserRole.STUDENT, UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  validate({ query: listTasksQuerySchema }),
  taskController.listTasks,
);

taskRouter.post(
  "/",
  authorize(UserRole.STUDENT),
  validate({ body: createTaskBodySchema }),
  taskController.createTask,
);

taskRouter.get(
  "/:taskId",
  authorize(UserRole.STUDENT, UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  validate({ params: taskIdParamsSchema }),
  taskController.getTaskById,
);

taskRouter.patch(
  "/:taskId",
  authorize(UserRole.STUDENT),
  validate({ params: taskIdParamsSchema, body: updateTaskBodySchema }),
  taskController.updateTask,
);

taskRouter.post(
  "/:taskId/assignments",
  authorize(UserRole.STUDENT),
  validate({ params: taskIdParamsSchema, body: assignTaskBodySchema }),
  taskController.assignMember,
);

taskRouter.delete(
  "/:taskId/assignments/:assignmentId",
  authorize(UserRole.STUDENT),
  validate({ params: removeTaskAssignmentParamsSchema }),
  taskController.removeAssignment,
);

taskRouter.post(
  "/:taskId/progress",
  authorize(UserRole.STUDENT),
  validate({ params: taskIdParamsSchema, body: createStudentProgressBodySchema }),
  taskController.addStudentProgress,
);

taskRouter.post(
  "/:taskId/feedback",
  authorize(UserRole.ADVISOR),
  validate({ params: taskIdParamsSchema, body: createAdvisorFeedbackBodySchema }),
  taskController.addAdvisorFeedback,
);
