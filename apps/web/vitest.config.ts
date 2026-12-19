import path from "node:path";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    exclude: [
      ...configDefaults.exclude,
      "src/features/grade-calculation-result-publication/**/*.test.ts",
      "src/features/academic-administration/schemas/academic.schema.test.ts",
    ],
  },
});
