import { z } from "zod";

export const createCycleSchema = z.object({
  name: z.string().trim().min(2).max(100),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
}).refine((data) => data.endDate > data.startDate, {
  message: "End date must be after start date",
  path: ["endDate"],
});

export const cycleIdSchema = z.object({
  id: z.string().uuid(),
});

export const registerStudentSchema = z.object({
  studentUserId: z.string().uuid(),
  cycleId: z.string().uuid(),
});

export const createGroupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  cycleId: z.string().uuid(),
  studentUserIds: z.array(z.string().uuid()).min(3).max(5),
}).refine(
  (data) => new Set(data.studentUserIds).size === data.studentUserIds.length,
  { message: "A student cannot be added more than once" },
);

export const groupIdSchema = z.object({
  id: z.string().uuid(),
});

export const addMemberSchema = z.object({
  studentUserId: z.string().uuid(),
});

export const memberIdSchema = z.object({
  memberId: z.string().uuid(),
});

export const assignAdvisorSchema = z.object({
  advisorUserId: z.string().uuid(),
});

export const listGroupsSchema = z.object({
  cycleId: z.string().uuid().optional(),
});

export type CreateCycleInput = z.infer<typeof createCycleSchema>;
export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;
export type CreateGroupInput = z.infer<typeof createGroupSchema>;