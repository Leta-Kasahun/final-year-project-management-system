import type { UserRole } from "../../../../generated/prisma/client.js";
import type { PaginationMetadata } from "../../../../shared/index.js";

export interface UserDto {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string | null;
  studentId: string | null;
  role: UserRole;
  isActive: boolean;
  firstLoginCompleted: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type UserSortField =
  | "firstName"
  | "username"
  | "role"
  | "email"
  | "studentId"
  | "isActive"
  | "createdAt";

export type SortOrder = "asc" | "desc";

export interface ListUsersQuery {
  page: number;
  limit: number;
  role?: UserRole | undefined;
  isActive?: boolean | undefined;
  search?: string | undefined;
  sortBy?: UserSortField | undefined;
  sortOrder?: SortOrder | undefined;
}

export interface ListUsersResult {
  items: UserDto[];
  pagination: PaginationMetadata;
}

export interface CreateUserInput {
  firstName: string;
  lastName: string;
  email?: string;
  role: UserRole;
  username?: string;
}

export interface UpdateUserInput {
  firstName?: string;
  lastName?: string;
  email?: string | null;
  role?: UserRole;
  reason?: string;
}

export interface UserRequestContext {
  actorId: string;
  actorRole: UserRole;
  ipAddress: string | null;
  userAgent: string | null;
}
