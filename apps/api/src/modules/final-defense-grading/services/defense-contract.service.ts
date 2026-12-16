import { NotFoundError } from "../../../shared/index.js";
import { defenseQueryRepository } from "../repository/index.js";
import type { M08DefenseGradeInput } from "../types/index.js";
import { toM08DefenseGradeInput } from "./defense.mapper.js";

/**
 * Cross-module integration contract for Module 10 (Grade Calculation & Result Publication).
 */
export const defenseContractService = {
  async getGradingInputsByDefenseId(
    defenseId: string,
  ): Promise<M08DefenseGradeInput[]> {
    const defense = await defenseQueryRepository.findDefenseById(defenseId);
    if (!defense) {
      throw new NotFoundError("Defense record not found");
    }
    const grades =
      await defenseQueryRepository.findContractGradesByDefenseId(defenseId);
    return grades.map(toM08DefenseGradeInput);
  },

  async listSubmittedGradingInputs(
    academicCycleId?: string,
  ): Promise<M08DefenseGradeInput[]> {
    const grades =
      await defenseQueryRepository.findSubmittedContractGrades(academicCycleId);
    return grades.map(toM08DefenseGradeInput);
  },
};
