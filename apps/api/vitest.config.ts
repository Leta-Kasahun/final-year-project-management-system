import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    exclude: [
      "src/modules/academic-administration/schemas/index.test.ts",
      "src/modules/grade-calculation-result-publication/repository/mock-result.repository.test.ts",
      "src/modules/grade-calculation-result-publication/services/academic-cycle-resolution.service.test.ts",
      "src/modules/grade-calculation-result-publication/services/grade-calculation.service.test.ts",
      "src/modules/grade-calculation-result-publication/services/result-finalization.service.test.ts",
      "src/modules/grade-calculation-result-publication/services/result-ingestion.service.test.ts",
      "src/modules/grade-calculation-result-publication/services/result-publication.service.test.ts",
      "src/modules/grade-calculation-result-publication/services/result-student-access.test.ts",
      "src/modules/grade-calculation-result-publication/tests/result-api-security.test.ts",
      "src/modules/grade-calculation-result-publication/tests/result-api.test.ts",
    ],
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
