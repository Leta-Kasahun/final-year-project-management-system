import { z } from "zod";

const passwordRule = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must not exceed 128 characters");

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Username, email, or student ID is required"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: passwordRule,
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "New password must be different from current password",
    path: ["newPassword"],
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const firstLoginSetupSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(50, "Username must not exceed 50 characters")
      .regex(/^[a-zA-Z0-9._-]+$/, "Username contains invalid characters"),
    studentId: z.string().trim().optional(),
    newPassword: passwordRule,
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "New password must be different from temporary password",
    path: ["newPassword"],
  });
