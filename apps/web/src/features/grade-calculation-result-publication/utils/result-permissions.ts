import { USER_ROLES, type UserRole } from "@/constants/roles";
import type { ResultRecord } from "../types/result.types";

export type ResultWorkspaceRole =
  | typeof USER_ROLES.EXAMINER_COMMITTEE
  | typeof USER_ROLES.DEPARTMENT_HEAD;

export type ResultActorRole =
  | ResultWorkspaceRole
  | typeof USER_ROLES.STUDENT;

export interface ResultWorkspaceActorScope {
  id: string;
  role: ResultWorkspaceRole;
}

export interface ResultActorScope {
  id: string;
  role: ResultActorRole;
}

// The API already scopes examiner reads to their assigned defense records.
export function canEditDraft(role: UserRole, result: Pick<ResultRecord, "status">) {
  return role === USER_ROLES.EXAMINER_COMMITTEE && result.status === "DRAFT";
}

export function canIngestResults(role: UserRole) {
  return role === USER_ROLES.EXAMINER_COMMITTEE || role === USER_ROLES.DEPARTMENT_HEAD;
}

export function canPublishResults(role: UserRole, result?: Pick<ResultRecord, "status">) {
  if (role !== USER_ROLES.DEPARTMENT_HEAD) return false;
  return result ? result.status === "FINALIZED" : true;
}
