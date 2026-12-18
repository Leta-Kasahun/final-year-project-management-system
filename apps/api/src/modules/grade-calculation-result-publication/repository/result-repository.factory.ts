import { MockResultRepository } from "./mock-result.repository.js";
import { PrismaResultRepository } from "./prisma-result.repository.js";
import type { IResultRepository } from "./result.repository.interface.js";

export interface Module10RepositorySelection {
  repo: IResultRepository;
  isMockMode: boolean;
}

/**
 * Selects the Module 10 persistence backend explicitly.
 * Mock mode is strictly restricted to development when MODULE10_MOCK_MODE=true.
 */
export function createModule10Repository(options: {
  nodeEnv: "development" | "test" | "production";
  mockMode: boolean;
}): Module10RepositorySelection {
  if (options.nodeEnv === "production" && options.mockMode) {
    throw new Error("MODULE10_MOCK_MODE cannot be enabled in production");
  }

  if (options.nodeEnv === "development" && options.mockMode) {
    return {
      repo: new MockResultRepository(),
      isMockMode: true,
    };
  }

  return {
    repo: new PrismaResultRepository(),
    isMockMode: false,
  };
}
