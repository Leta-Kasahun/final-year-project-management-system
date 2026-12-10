import { z } from "zod";
import { UserRole } from "../../../../generated/prisma/client.js";

export const userIdParamsSchema = z.object({
  id: z.string().uuid("Invalid user ID"),
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  role: z.nativeEnum(UserRole).optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  search: z.string().trim().min(1).optional(),
  sortBy: z
    .enum([
      "firstName",
      "username",
      "role",
      "email",
      "studentId",
      "isActive",
      "createdAt",
    ])
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export const createUserBodySchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  email: z.string().trim().email("Invalid email address").optional(),
  role: z.nativeEnum(UserRole),
  username: z
    .string()
    .trim()
    .min(3)
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username contains invalid characters")
    .optional(),
});

export const updateUserBodySchema = z
  .object({
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
    email: z.string().trim().email().nullable().optional(),
    role: z.nativeEnum(UserRole).optional(),
    reason: z.string().trim().max(250).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const updateUserStatusBodySchema = z.object({
  isActive: z.boolean(),
});
