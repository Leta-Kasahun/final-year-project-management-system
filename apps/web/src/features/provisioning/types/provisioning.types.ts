export interface ProvisionStudentPayload {
  firstName: string;
  lastName: string;
  studentId?: string;
  email?: string;
}

export interface ProvisionedStudent {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string | null;
  studentId: string | null;
  role: string;
  isActive: boolean;
  firstLoginCompleted?: boolean;
  createdAt: string;
}

export interface ProvisionedCredentials {
  username: string;
  temporaryPassword: string;
}

export interface ProvisionStudentResponse {
  student: ProvisionedStudent;
  credentials: ProvisionedCredentials;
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

export interface BulkProvisionResponse {
  totalRows: number;
  createdCount: number;
  failedCount: number;
  results: BulkImportRowResult[];
  workbookBase64: string;
}

export interface ListStudentsParams {
  page: number;
  limit: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
