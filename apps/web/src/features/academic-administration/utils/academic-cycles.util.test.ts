import { describe, expect, it } from "vitest";
import type { AcademicCycle } from "../types";
import {
  filterAndSortCycles,
  getCycleStatus,
  getNextIsoDate,
} from "./academic-cycles.util";

const SAMPLE_CYCLES: AcademicCycle[] = [
  {
    id: "cycle-completed",
    name: "2024/2025 Cohort",
    startDate: "2024-09-01T00:00:00.000Z",
    endDate: "2025-06-30T00:00:00.000Z",
    createdAt: "2024-08-01T00:00:00.000Z",
  },
  {
    id: "cycle-active",
    name: "2026/2027 Cohort",
    startDate: "2026-09-01T00:00:00.000Z",
    endDate: "2027-06-30T00:00:00.000Z",
    createdAt: "2026-08-01T00:00:00.000Z",
  },
  {
    id: "cycle-upcoming",
    name: "2027/2028 Cohort",
    startDate: "2027-09-01T00:00:00.000Z",
    endDate: "2028-06-30T00:00:00.000Z",
    createdAt: "2026-10-01T00:00:00.000Z",
  },
];

describe("academic-cycles.util", () => {
  const reference = new Date("2026-12-18T12:00:00.000Z");

  it("computes next ISO date safely across month boundaries", () => {
    expect(getNextIsoDate("2026-01-31")).toBe("2026-02-01");
    expect(getNextIsoDate("invalid")).toBe("");
  });

  it("derives cycle lifecycle status from start and end dates", () => {
    expect(getCycleStatus(SAMPLE_CYCLES[0]!, reference)).toBe("COMPLETED");
    expect(getCycleStatus(SAMPLE_CYCLES[1]!, reference)).toBe("ACTIVE");
    expect(getCycleStatus(SAMPLE_CYCLES[2]!, reference)).toBe("UPCOMING");
  });

  it("filters by search and status and sorts by startDate descending", () => {
    const activeOnly = filterAndSortCycles(
      SAMPLE_CYCLES,
      {
        search: "2026",
        status: "ACTIVE",
        sortBy: "startDate",
        sortOrder: "desc",
      },
      reference,
    );

    expect(activeOnly).toHaveLength(1);
    expect(activeOnly[0]?.id).toBe("cycle-active");

    const sortedByName = filterAndSortCycles(
      SAMPLE_CYCLES,
      {
        search: "",
        status: "ALL",
        sortBy: "name",
        sortOrder: "asc",
      },
      reference,
    );
    expect(sortedByName.map((c) => c.id)).toEqual([
      "cycle-completed",
      "cycle-active",
      "cycle-upcoming",
    ]);
  });
});
