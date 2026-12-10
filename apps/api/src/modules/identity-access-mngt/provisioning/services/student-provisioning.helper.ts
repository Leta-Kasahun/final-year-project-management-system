import {
  ConflictError,
  generateTemporaryPassword,
  generateUsername,
  hashPassword,
} from "../../../../shared/index.js";
import { provisioningRepository } from "../repository/index.js";
import type { ProvisionStudentInput } from "../types/index.js";

async function resolveUniqueStudentUsername(
  firstName: string,
  lastName: string,
): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateUsername(firstName, lastName);
    const exists = await provisioningRepository.findExistingByUniqueFields({
      username: candidate,
    });
    if (!exists) return candidate;
  }
  throw new ConflictError("Unable to generate a unique username, please retry");
}

export async function createSingleStudentRecord(
  input: ProvisionStudentInput,
  actorId: string,
) {
  const existing = await provisioningRepository.findExistingByUniqueFields({
    ...(input.studentId !== undefined ? { studentId: input.studentId } : {}),
    ...(input.email !== undefined ? { email: input.email } : {}),
  });

  if (existing) {
    if (input.studentId && existing.studentId === input.studentId) {
      throw new ConflictError(`Student ID "${input.studentId}" already exists`);
    }
    if (input.email && existing.email === input.email) {
      throw new ConflictError(`Email "${input.email}" already exists`);
    }
  }

  const username = await resolveUniqueStudentUsername(
    input.firstName,
    input.lastName,
  );
  const temporaryPassword = generateTemporaryPassword(username);
  const passwordHash = await hashPassword(temporaryPassword);

  const student = await provisioningRepository.createStudent({
    firstName: input.firstName,
    lastName: input.lastName,
    username,
    passwordHash,
    createdById: actorId,
    ...(input.studentId !== undefined ? { studentId: input.studentId } : {}),
    ...(input.email !== undefined ? { email: input.email } : {}),
  });

  return { student, username, temporaryPassword };
}
