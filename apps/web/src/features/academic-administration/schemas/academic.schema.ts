import { z } from "zod";

export const createCycleFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Cycle name must contain at least 2 characters.")
      .max(100, "Cycle name must not exceed 100 characters."),
    startDate: z.string().min(1, "Please select a start date."),
    endDate: z.string().min(1, "Please select an end date."),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after start date.",
    path: ["endDate"],
  });

export const studentRegistrationFormSchema = z.object({
  cycleId: z.string().min(1, "Please select an academic cycle."),
  studentUserId: z.string().min(1, "Please select a student."),
});

export const batchStudentRegistrationFormSchema = z.object({
  cycleId: z.string().min(1, "Please select an academic cycle."),
  studentUserIds: z
    .array(z.string().min(1, "Invalid student ID."))
    .min(1, "Please select at least one student."),
});

export const createGroupFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Group name must contain at least 2 characters.")
      .max(100, "Group name must not exceed 100 characters."),
    cycleId: z.string().min(1, "Please select an academic cycle."),
    studentUserIds: z
      .array(z.string().min(1, "Invalid student ID."))
      .min(3, "A project group must contain at least 3 students.")
      .max(5, "A project group cannot contain more than 5 students."),
  })
  .refine(
    (data) =>
      new Set(data.studentUserIds).size === data.studentUserIds.length,
    {
      message: "A student cannot be added more than once.",
      path: ["studentUserIds"],
    },
  );

