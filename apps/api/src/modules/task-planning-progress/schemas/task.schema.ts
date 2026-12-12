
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

export const createTaskSchema = z.object({
  body: z.object({
    groupId: uuidSchema,
    title: titleSchema,
    description: descriptionSchema,
    reportingWeek: z.coerce.number().int().positive(),
    deadline: deadlineSchema,
    priority: z.enum(TaskPriority).default(TaskPriority.MEDIUM),
  }),
});

export const updateTaskSchema = z.object({
  params: z.object({
    taskId: uuidSchema,
  }),
  body: z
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
    }),
});

export const taskIdSchema = z.object({
  params: z.object({
    taskId: uuidSchema,
  }),
});

export const assignTaskSchema = z.object({
  params: z.object({
    taskId: uuidSchema,
  }),
  body: z.object({
    groupMemberId: uuidSchema,
  }),
});

export const removeTaskAssignmentSchema = z.object({
  params: z.object({
    taskId: uuidSchema,
    assignmentId: uuidSchema,
  }),
});

export const createStudentProgressSchema = z.object({
  params: z.object({
    taskId: uuidSchema,
  }),
  body: z.object({
    content: z.string().trim().min(1).max(5000),
    percentage: z.coerce.number().int().min(0).max(100).optional(),
  }),
});

export const createAdvisorFeedbackSchema = z.object({
  params: z.object({
    taskId: uuidSchema,
  }),
  body: z.object({
    content: z.string().trim().min(1).max(5000),
  }),
});

export const listTasksSchema = z.object({
  query: z.object({
    groupId: uuidSchema.optional(),
    reportingWeek: z.coerce.number().int().positive().optional(),
    priority: z.enum(TaskPriority).optional(),
    status: z.enum(TaskStatus).optional(),
    assignedStudentId: uuidSchema.optional(),
    overdue: z.enum(["true", "false"]).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>["body"];
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>["body"];
export type AssignTaskInput = z.infer<typeof assignTaskSchema>["body"];
export type StudentProgressInput =
  z.infer<typeof createStudentProgressSchema>["body"];
export type AdvisorFeedbackInput =
  z.infer<typeof createAdvisorFeedbackSchema>["body"];
export type ListTasksInput = z.infer<typeof listTasksSchema>["query"];
