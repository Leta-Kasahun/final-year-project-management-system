import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../../shared/index.js";
import { academicCycleRepository } from "../repository/academic-cycle.repository.js";
import type { CreateCycleInput, UpdateCycleInput } from "../schemas/index.js";

function validateCycleDates(startDate: Date, endDate: Date) {
  if (endDate <= startDate) {
    throw new BadRequestError("End date must be after start date");
  }
}

export const academicCycleService = {
  async create(input: CreateCycleInput) {
    validateCycleDates(input.startDate, input.endDate);

    const existing = await academicCycleRepository.findByName(input.name);
    if (existing) {
      throw new ConflictError("An academic cycle with this name already exists");
    }

    return academicCycleRepository.create(input);
  },

  async update(id: string, input: UpdateCycleInput) {
    validateCycleDates(input.startDate, input.endDate);

    const current = await academicCycleRepository.findById(id);
    if (!current) {
      throw new NotFoundError("Academic cycle not found");
    }

    const existing = await academicCycleRepository.findByName(input.name, id);
    if (existing) {
      throw new ConflictError("An academic cycle with this name already exists");
    }

    return academicCycleRepository.update(id, input);
  },

  async remove(id: string) {
    const current = await academicCycleRepository.findByIdWithDependencies(id);
    if (!current) {
      throw new NotFoundError("Academic cycle not found");
    }

    const hasDependencies = Object.values(current._count).some(
      (count) => count > 0,
    );
    if (hasDependencies) {
      throw new ConflictError(
        "Cannot delete an academic cycle that already has registrations, groups, or academic records.",
      );
    }

    return academicCycleRepository.deleteById(id);
  },

  list() {
    return academicCycleRepository.list();
  },
};
