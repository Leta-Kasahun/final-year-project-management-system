import { z } from "zod";

export const provisionStudentBodySchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  studentId: z.string().trim().min(1).max(50).optional(),
  email: z.string().trim().email("Invalid email address").optional(),
});

export const bulkImportQuerySchema = z.object({
  format: z.enum(["xlsx", "json"]).default("xlsx"),
});
