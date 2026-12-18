import { z } from "zod";

export const createTaskFormSchema = z.object({
  groupId: z.string().min(1, "Please select a project group."),
  title: z
    .string()
    .trim()
    .min(3, "Task title must be at least 3 characters.")
    .max(150, "Task title cannot exceed 150 characters."),
  description: z
    .string()
    .trim()
    .min(1, "Task description is required.")
    .max(5000, "Description cannot exceed 5000 characters."),
  reportingWeek: z.coerce
    .number()
    .int("Reporting week must be a whole number.")
    .min(1, "Reporting week must be at least 1."),
  deadline: z.string().min(1, "Please choose a deadline."),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  assigneeMemberIds: z.array(z.string()),
});

export const editTaskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Task title must be at least 3 characters.")
    .max(150, "Task title cannot exceed 150 characters."),
  description: z
    .string()
    .trim()
    .min(1, "Task description is required.")
    .max(5000, "Description cannot exceed 5000 characters."),
  reportingWeek: z.coerce
    .number()
    .int("Reporting week must be a whole number.")
    .min(1, "Reporting week must be at least 1."),
  deadline: z.string().min(1, "Please choose a deadline."),
});

export const studentProgressFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Please enter a progress update.")
    .max(5000, "Progress update cannot exceed 5000 characters."),
  percentage: z
    .union([
      z.literal(""),
      z.coerce
        .number()
        .int("Completion % must be a whole number.")
        .min(0, "Completion % must be between 0 and 100.")
        .max(100, "Completion % must be between 0 and 100."),
    ])
    .optional(),
});

export const advisorFeedbackFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Please enter advisor feedback.")
    .max(5000, "Feedback cannot exceed 5000 characters."),
});
