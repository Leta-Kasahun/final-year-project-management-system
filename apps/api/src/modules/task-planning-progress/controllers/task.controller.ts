import type { Request, Response } from "express";
import { UnauthorizedError, asyncHandler } from "../../../shared/index.js";
import {
  listTasksQuerySchema,
  removeTaskAssignmentParamsSchema,
  taskIdParamsSchema,
  type AdvisorFeedbackInput,
  type AssignTaskInput,
  type CreateTaskInput,
  type StudentProgressInput,
  type UpdateTaskInput,
} from "../schemas/index.js";
import { taskService } from "../services/index.js";
import type { TaskActorContext } from "../types/index.js";

function extractContext(req: Request): TaskActorContext {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return {
    actorId: req.user.id,
    actorRole: req.user.role,
    ipAddress: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  };
}

export const taskController = {
  getAccessibleGroups: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const groups = await taskService.getAccessibleGroups(ctx);
    res.status(200).json({ success: true, data: { groups } });
  }),

  listTasks: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const query = listTasksQuerySchema.parse(req.query);
    const data = await taskService.listTasks(query, ctx);
    res.status(200).json({ success: true, data });
  }),

  getTaskById: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const task = await taskService.getTaskById(taskId, ctx);
    res.status(200).json({ success: true, data: { task } });
  }),

  createTask: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const task = await taskService.createTask(req.body as CreateTaskInput, ctx);
    res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: { task },
    });
  }),

  updateTask: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const task = await taskService.updateTask(
      taskId,
      req.body as UpdateTaskInput,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: { task },
    });
  }),

  assignMember: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const task = await taskService.assignMember(
      taskId,
      req.body as AssignTaskInput,
      ctx,
    );
    res.status(201).json({
      success: true,
      message: "Group member assigned to task",
      data: { task },
    });
  }),

  removeAssignment: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { taskId, assignmentId } = removeTaskAssignmentParamsSchema.parse(
      req.params,
    );
    const task = await taskService.removeAssignment(taskId, assignmentId, ctx);
    res.status(200).json({
      success: true,
      message: "Task assignment removed",
      data: { task },
    });
  }),

  addStudentProgress: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const task = await taskService.addStudentProgress(
      taskId,
      req.body as StudentProgressInput,
      ctx,
    );
    res.status(201).json({
      success: true,
      message: "Task progress updated",
      data: { task },
    });
  }),

  addAdvisorFeedback: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const task = await taskService.addAdvisorFeedback(
      taskId,
      req.body as AdvisorFeedbackInput,
      ctx,
    );
    res.status(201).json({
      success: true,
      message: "Advisor feedback recorded",
      data: { task },
    });
  }),
};
