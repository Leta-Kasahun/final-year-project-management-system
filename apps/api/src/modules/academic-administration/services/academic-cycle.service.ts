import { BadRequestError, ConflictError } from "../../../shared/index.js";
import { academicCycleRepository } from "../repository/academic-cycle.repository.js";
import type { CreateCycleInput } from "../schemas/index.js";

export const academicCycleService = {
  async create(input: CreateCycleInput) {
    if (input.endDate <= input.startDate) {
      throw new BadRequestError("End date must be after start date");
    }

    const existing = await academicCycleRepository.findByName(input.name);
    if (existing) {
      throw new ConflictError("An academic cycle with this name already exists");
    }

    return academicCycleRepository.create(input);
  },

  list() {
    return academicCycleRepository.list();
  },
};
