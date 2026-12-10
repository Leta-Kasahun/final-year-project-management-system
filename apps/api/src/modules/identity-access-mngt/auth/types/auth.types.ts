import type { UserRole } from "../../../../generated/prisma/client.js";

export interface LoginInput {
  identifier: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface FirstLoginSetupInput {
  currentPassword: string;
  username: string;
  studentId?: string;
  newPassword: string;
}

export interface RequestContext {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AuthUserDto {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string | null;
  studentId: string | null;
  role: UserRole;
  firstLoginCompleted: boolean;
  mustChangePassword: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: AuthUserDto;
  tokens: AuthTokens;
}
