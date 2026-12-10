import type { UserRole } from "../../../../generated/prisma/client.js";
import { ConflictError, generateUsername } from "../../../../shared/index.js";
import { userRepository } from "../repository/index.js";
import type { UserDto } from "../types/index.js";

export function toUserDto(user: {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string | null;
  studentId: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  firstLoginSetup: { isCompleted: boolean; mustChangePassword: boolean } | null;
}): UserDto {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    email: user.email,
    studentId: user.studentId,
    role: user.role,
    isActive: user.isActive,
    firstLoginCompleted: user.firstLoginSetup?.isCompleted ?? true,
    mustChangePassword: user.firstLoginSetup?.mustChangePassword ?? false,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function resolveUniqueUsername(firstName: string, lastName: string) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateUsername(firstName, lastName);
    const exists = await userRepository.findByUsername(candidate);
    if (!exists) return candidate;
  }
  throw new ConflictError("Unable to generate a unique username, please retry");
}
