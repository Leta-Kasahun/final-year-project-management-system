export interface ProvisionStudentInput {
  firstName: string;
  lastName: string;
  studentId?: string | undefined;
  email?: string | undefined;
}

export interface ProvisionedStudentCredentials {
  firstName: string;
  lastName: string;
  studentId: string | null;
  email: string | null;
  username: string;
  temporaryPassword: string;
}

export interface BulkImportRowResult {
  rowNumber: number;
  firstName: string;
  lastName: string;
  studentId: string | null;
  email: string | null;
  username: string | null;
  temporaryPassword: string | null;
  status: "CREATED" | "FAILED";
  error: string | null;
}

export interface BulkProvisionResult {
  totalRows: number;
  createdCount: number;
  failedCount: number;
  results: BulkImportRowResult[];
}

export interface ProvisioningRequestContext {
  actorId: string;
  ipAddress: string | null;
  userAgent: string | null;
}
