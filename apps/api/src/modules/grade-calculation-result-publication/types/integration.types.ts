export type UpstreamGradingStatus = "DRAFT" | "SUBMITTED";

export type UpstreamDefenseStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface UpstreamExaminerAssignment {
  examinerId: string;
  defenseRecordId: string;
  isAssigned: boolean;
}

/**
 * Examiner authorization scope derived from M08 DefenseRecord.examinerId
 * and/or Grade.examinerId using the authenticated M01 User.id.
 */
export interface ExaminerAssignmentScope {
  examinerUserId: string;
  defenseRecordId: string;
  assignedViaDefense: boolean;
  assignedViaGrade: boolean;
  isAssigned: boolean;
}

export interface IExaminerAssignmentReader {
  isExaminerAssignedToDefense(
    examinerUserId: string,
    defenseRecordId: string,
  ): Promise<boolean>;
  getExaminerAssignmentScope(
    examinerUserId: string,
    defenseRecordId: string,
  ): Promise<ExaminerAssignmentScope | null>;
  listAssignedDefenseIds(examinerUserId: string): Promise<string[]>;
}

/**
 * Canonical upstream grading input consumed by Module 10 from Module 8.
 * Distinct student identifiers follow M01/M02/M08 ownership:
 * - studentProfileId -> M02 Student.id (M08 Grade.studentId)
 * - studentUserId -> M01 User.id (M02 Student.userId)
 * - universityStudentId -> M01 User.studentId (nullable university ID)
 */
export interface UpstreamGradingRecord {
  gradeId: string;
  defenseRecordId: string;
  academicCycleId: string;
  groupId: string;
  approvedTitleId: string | null;
  projectTitle: string | null;
  studentProfileId: string;
  studentUserId: string;
  universityStudentId: string | null;
  studentName: string;
  examinerId: string;
  documentationMark: number | null;
  implementationMark: number | null;
  proposalMark: number | null;
  individualMark: number | null;
  gradeVersion: number;
  sourceGradingStatus: UpstreamGradingStatus;
  defenseStatus: UpstreamDefenseStatus;
  defenseAcademicCycleId?: string | undefined;
  defenseGroupId?: string | undefined;
  studentRole?: string | undefined;
  studentIsActive?: boolean | undefined;
}
