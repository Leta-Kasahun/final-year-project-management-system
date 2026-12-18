import { ConflictError, NotFoundError } from "../../../shared/index.js";
import { academicCycleRepository } from "../repository/academic-cycle.repository.js";
import { studentRegistrationRepository } from "../repository/student-registration.repository.js";
import type { RegisterStudentInput } from "../schemas/index.js";

export const studentRegistrationService = {
  async listByCycle(cycleId: string) {
    const cycle = await academicCycleRepository.findById(cycleId);
    if (!cycle) throw new NotFoundError("Academic cycle not found");

    return studentRegistrationRepository.listByCycle(cycleId);
  },

  async register(input: RegisterStudentInput) {
    const cycle = await academicCycleRepository.findById(input.cycleId);
    if (!cycle) throw new NotFoundError("Academic cycle not found");

    const [student] = await studentRegistrationRepository.findStudentProfiles([
      input.studentUserId,
    ]);
    if (!student) throw new NotFoundError("Student profile not found");

    const existing = await studentRegistrationRepository.find(
      student.id,
      input.cycleId,
    );
    if (existing) {
      throw new ConflictError("Student is already registered in this cycle");
    }

    return studentRegistrationRepository.register(student.id, input.cycleId);
  },
};
