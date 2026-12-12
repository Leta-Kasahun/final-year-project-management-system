import { z } from "zod";
import {
  TaskPriority,
  TaskStatus,
} from "../../../generated/prisma/client.js";

const uuidSchema = z.string().uuid("Invalid ID");

const titleSchema = z
  .string()
  .trim()
  .min(3, "Task title must contain at least 3 characters")
  .max(150, "Task title cannot exceed 150 characters");

const descriptionSchema = z
  .string()
  .trim()
  .min(1, "Task description is required")
  .max(5000, "Task description cannot exceed 5000 characters");

const deadlineSchema = z.iso.datetime({
  message: "Deadline must be a valid ISO 8601 datetime",
});

export const createTaskBodySchema = z.object({
  groupId: uuidSchema,
  title: titleSchema,
  description: descriptionSchema,
  reportingWeek: z.coerce.number().int().positive("Reporting week must be at least 1"),
  deadline: deadlineSchema,
  priority: z.enum(TaskPriority).default(TaskPriority.MEDIUM),
  assigneeMemberIds: z.array(uuidSchema).max(10).optional(),
});

export const updateTaskBodySchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    reportingWeek: z.coerce.number().int().positive().optional(),
    deadline: deadlineSchema.optional(),
    priority: z.enum(TaskPriority).optional(),
    status: z.enum(TaskStatus).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one task field must be provided",
  });

export const taskIdParamsSchema = z.object({
  taskId: uuidSchema,
});

export const assignTaskBodySchema = z.object({
  groupMemberId: uuidSchema,
});

export const removeTaskAssignmentParamsSchema = z.object({
  taskId: uuidSchema,
  assignmentId: uuidSchema,
});

export const createStudentProgressBodySchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Progress update content is required")
    .max(5000, "Progress update cannot exceed 5000 characters"),
  percentage: z.coerce.number().int().min(0).max(100).optional(),
});

export const createAdvisorFeedbackBodySchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Advisor feedback content is required")
    .max(5000, "Advisor feedback cannot exceed 5000 characters"),
});

export const listTasksQuerySchema = z.object({
  groupId: uuidSchema.optional(),
  reportingWeek: z.coerce.number().int().positive().optional(),
  priority: z.enum(TaskPriority).optional(),
  status: z.enum(TaskStatus).optional(),
  assignedStudentId: uuidSchema.optional(),
  overdue: z.enum(["true", "false"]).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateTaskInput = z.infer<typeof createTaskBodySchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskBodySchema>;
export type AssignTaskInput = z.infer<typeof assignTaskBodySchema>;
export type StudentProgressInput = z.infer<typeof createStudentProgressBodySchema>;
export type AdvisorFeedbackInput = z.infer<typeof createAdvisorFeedbackBodySchema>;
export type ListTasksInput = z.infer<typeof listTasksQuerySchema>;
