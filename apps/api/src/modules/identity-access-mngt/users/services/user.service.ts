import {
  AuditAction,
  AuditEntityType,
  ConflictError,
  NotFoundError,
  generateTemporaryPassword,
  hashPassword,
} from "../../../../shared/index.js";
import { userRepository, userSecurityRepository } from "../repository/index.js";
import type {
  CreateUserInput,
  ListUsersQuery,
  ListUsersResult,
  UpdateUserInput,
  UserDto,
  UserRequestContext,
} from "../types/index.js";
import { resolveUniqueUsername, toUserDto } from "./user.mapper.js";

export const userService = {
  async listUsers(query: ListUsersQuery): Promise<ListUsersResult> {
    const { items, total } = await userRepository.findMany(query);
    return {
      items: items.map(toUserDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getUserById(id: string): Promise<UserDto> {
    const user = await userRepository.findById(id);
    if (!user) throw new NotFoundError("User not found");
    return toUserDto(user);
  },

  async createUser(input: CreateUserInput, ctx: UserRequestContext) {
    if (input.email) {
      const emailExists = await userRepository.findByEmail(input.email);
      if (emailExists) throw new ConflictError("Email is already registered");
    }

    const username = input.username
      ? input.username
      : await resolveUniqueUsername(input.firstName, input.lastName);

    if (input.username) {
      const usernameExists = await userRepository.findByUsername(input.username);
      if (usernameExists) throw new ConflictError("Username is already taken");
    }

    const temporaryPassword = generateTemporaryPassword(username);
    const passwordHash = await hashPassword(temporaryPassword);

    const user = await userRepository.createWithFirstLogin({
      firstName: input.firstName,
      lastName: input.lastName,
      username,
      passwordHash,
      role: input.role,
      createdById: ctx.actorId,
      ...(input.email !== undefined ? { email: input.email } : {}),
    });

    await userSecurityRepository.createAuditLog({
      actorId: ctx.actorId,
      action: AuditAction.USER_CREATED,
      entityType: AuditEntityType.USER,
      entityId: user.id,
      metadata: { role: user.role, username: user.username },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return {
      user: toUserDto(user),
      credentials: { username, temporaryPassword },
    };
  },

  async updateUser(id: string, input: UpdateUserInput, ctx: UserRequestContext) {
    const existing = await userRepository.findById(id);
    if (!existing) throw new NotFoundError("User not found");

    const updated = await userRepository.updateById(id, {
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.role !== undefined ? { role: input.role } : {}),
    });

    const isRoleChanged =
      input.role !== undefined && input.role !== existing.role;

    await userSecurityRepository.createAuditLog({
      actorId: ctx.actorId,
      action: isRoleChanged ? AuditAction.ROLE_UPDATED : AuditAction.USER_UPDATED,
      entityType: AuditEntityType.USER,
      entityId: id,
      metadata: {
        ...input,
        ...(isRoleChanged ? { previousRole: existing.role } : {}),
      },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return toUserDto(updated);
  },
};
