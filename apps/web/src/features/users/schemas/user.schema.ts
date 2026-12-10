import { z } from "zod";
import { USER_ROLES } from "@/constants";

const roleValues = [
  USER_ROLES.SUPER_ADMIN,
  USER_ROLES.DEPARTMENT_HEAD,
  USER_ROLES.STUDENT,
  USER_ROLES.ADVISOR,
  USER_ROLES.EXAMINER_COMMITTEE,
  USER_ROLES.PROPOSAL_COMMITTEE,
] as const;

export const createUserSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .or(z.literal("")),
  role: z.enum(roleValues),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, "Invalid username characters")
    .optional()
    .or(z.literal("")),
});

export const updateUserSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .or(z.literal("")),
  role: z.enum(roleValues),
  reason: z.string().trim().max(250).optional().or(z.literal("")),
});
