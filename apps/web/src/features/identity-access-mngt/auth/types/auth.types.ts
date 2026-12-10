import type { UserRole } from "@/constants";

export interface AuthUser {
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

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface FirstLoginSetupPayload {
  currentPassword: string;
  username: string;
  studentId?: string;
  newPassword: string;
}

export interface AuthResponseData {
  user: AuthUser;
  accessToken?: string;
}
