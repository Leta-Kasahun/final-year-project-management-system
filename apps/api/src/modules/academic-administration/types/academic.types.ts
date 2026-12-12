import type {
  CreateCycleInput,
  CreateGroupInput,
  RegisterStudentInput,
} from "../schemas/index.js";

export type AcademicCycleCreateInput = CreateCycleInput;
export type StudentRegistrationInput = RegisterStudentInput;
export type ProjectGroupCreateInput = CreateGroupInput;

export interface AcademicListFilters {
  cycleId?: string;
  userId: string;
  role: string;
}
