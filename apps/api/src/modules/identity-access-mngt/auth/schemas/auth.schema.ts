import { z } from "zod";

const passwordRules = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must not exceed 128 characters");

export const loginBodySchema = z.object({
  identifier: z.string().trim().min(1, "Username, email, or student ID is required"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordBodySchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: passwordRules,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from current password",
    path: ["newPassword"],
  });

export const firstLoginSetupBodySchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(50, "Username must not exceed 50 characters")
      .regex(/^[a-zA-Z0-9._-]+$/, "Username contains invalid characters"),
    studentId: z.string().trim().min(1, "Student ID cannot be empty").optional(),
    newPassword: passwordRules,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from current password",
    path: ["newPassword"],
  });
