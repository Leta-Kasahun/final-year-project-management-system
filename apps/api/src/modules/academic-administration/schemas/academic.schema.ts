
import { z } from "zod";

export const createCycleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Cycle name must contain at least 2 characters.")
    .max(100, "Cycle name must not exceed 100 characters."),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
}).refine((data) => data.endDate > data.startDate, {
  message: "End date must be after start date.",
  path: ["endDate"],
});

export const cycleIdSchema = z.object({
  id: z.string().uuid("Invalid academic cycle ID."),
});

export const updateCycleSchema = createCycleSchema;

export const registerStudentSchema = z.object({
  studentUserId: z.string().uuid("Please provide a valid student ID."),
  cycleId: z.string().uuid("Please provide a valid academic cycle ID."),
});

export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Group name must contain at least 2 characters.")
    .max(100, "Group name must not exceed 100 characters."),
  cycleId: z.string().uuid("Please select a valid academic cycle."),
  studentUserIds: z
    .array(z.string().uuid("Invalid student ID."))
    .min(3, "A project group must contain at least 3 students.")
    .max(5, "A project group cannot contain more than 5 students."),
}).refine(
  (data) => new Set(data.studentUserIds).size === data.studentUserIds.length,
  {
    message: "A student cannot be added more than once.",
    path: ["studentUserIds"],
  },
);

export const groupIdSchema = z.object({
  id: z.string().uuid("Invalid project group ID."),
});

export const addMemberSchema = z.object({
  studentUserId: z.string().uuid("Please provide a valid student ID."),
});

export const memberIdSchema = z.object({
  memberId: z.string().uuid("Invalid group member ID."),
});

export const assignAdvisorSchema = z.object({
  advisorUserId: z.string().uuid("Please select a valid advisor."),
});

export const listGroupsSchema = z.object({
  cycleId: z.string().uuid("Invalid academic cycle filter.").optional(),
});

export const listRegistrationsSchema = z.object({
  cycleId: z.string().uuid("Please provide a valid academic cycle ID."),
});

export type CreateCycleInput = z.infer<typeof createCycleSchema>;
export type UpdateCycleInput = z.infer<typeof updateCycleSchema>;
export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;
export type CreateGroupInput = z.infer<typeof createGroupSchema>;
