import type { UserRole } from "@/constants";

export interface UserItem {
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
  createdAt: string;
  updatedAt: string;
}

export interface ListUsersParams {
  page: number;
  limit: number;
  role?: UserRole;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  email?: string;
  role: UserRole;
  username?: string;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  email?: string | null;
  role?: UserRole;
  reason?: string;
}

export interface UserCredentialsResult {
  user: UserItem;
  credentials: {
    username: string;
    temporaryPassword: string;
  };
}
