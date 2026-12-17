import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createMockFixtures } from "../mocks/result.fixtures.js";
import { MockResultRepository } from "../repository/mock-result.repository.js";
import type { AcademicCycleMetadata } from "../types/index.js";
import {
  compareAcademicCyclesDesc,
  getResolvedAcademicCycles,
  isCycleActiveAt,
  resolveAcademicCycleSelection,
} from "./academic-cycle-resolution.service.js";
import { listResults } from "./result-query.service.js";

describe("Academic Cycle Resolution Service (UD-M10-13)", () => {
  const cycles: AcademicCycleMetadata[] = [
    {
      id: "cyc-2025",
      name: "2025 Cycle",
      startDate: "2025-01-01T00:00:00.000Z",
      endDate: "2025-12-31T23:59:59.999Z",
      createdAt: "2024-12-01T00:00:00.000Z",
    },
    {
      id: "cyc-2026-fall",
      name: "2026 Fall Cycle",
      startDate: "2026-09-01T00:00:00.000Z",
      endDate: "2027-06-30T23:59:59.999Z",
      createdAt: "2026-08-01T00:00:00.000Z",
    },
    {
      id: "cyc-2026-summer",
      name: "2026 Extended Cycle",
      startDate: "2026-06-01T00:00:00.000Z",
      endDate: "2027-01-31T23:59:59.999Z",
      createdAt: "2026-05-01T00:00:00.000Z",
    },
  ];

  it("enforces inclusive startDate and endDate boundaries using injectable clock", () => {
    const target = cycles[0]!;
    assert.equal(isCycleActiveAt(target, new Date("2025-01-01T00:00:00.000Z")), true);
    assert.equal(isCycleActiveAt(target, new Date("2025-12-31T23:59:59.999Z")), true);
    assert.equal(isCycleActiveAt(target, new Date("2024-12-31T23:59:59.999Z")), false);
    assert.equal(isCycleActiveAt(target, new Date("2026-01-01T00:00:00.000Z")), false);
  });

  it("orders active cycles by startDate DESC and uses createdAt/id tie-breaking when dates tie", () => {
    const overlapping = resolveAcademicCycleSelection(cycles, {
      now: new Date("2026-10-15T12:00:00.000Z"),
    });
    assert.equal(overlapping.resolutionMode, "active_date_range");
    assert.equal(overlapping.hasMultipleActiveCycles, true);
    assert.equal(overlapping.matchingActiveCycleCount, 2);
    assert.equal(overlapping.activeCycle?.id, "cyc-2026-fall");
    assert.equal(overlapping.selectedCycle?.id, "cyc-2026-fall");
    assert.deepEqual(
      overlapping.cycles.map((c) => c.id),
      ["cyc-2026-fall", "cyc-2026-summer", "cyc-2025"],
    );

    const tied: AcademicCycleMetadata[] = [
      {
        id: "cyc-b",
        name: "Tie B",
        startDate: "2026-09-01T00:00:00.000Z",
        endDate: "2027-06-30T23:59:59.999Z",
        createdAt: "2026-08-01T00:00:00.000Z",
      },
      {
        id: "cyc-a",
        name: "Tie A",
        startDate: "2026-09-01T00:00:00.000Z",
        endDate: "2027-06-30T23:59:59.999Z",
        createdAt: "2026-08-01T00:00:00.000Z",
      },
      {
        id: "cyc-newer",
        name: "Tie Newer CreatedAt",
        startDate: "2026-09-01T00:00:00.000Z",
        endDate: "2027-06-30T23:59:59.999Z",
        createdAt: "2026-08-15T00:00:00.000Z",
      },
    ];
    const sorted = [...tied].sort(compareAcademicCyclesDesc);
    assert.deepEqual(
      sorted.map((c) => c.id),
      ["cyc-newer", "cyc-a", "cyc-b"],
    );
  });

  it("handles zero matching cycles safely and gives explicit academicCycleId strict precedence", () => {
    const none = resolveAcademicCycleSelection(cycles, {
      now: new Date("2028-01-01T00:00:00.000Z"),
    });
    assert.equal(none.resolutionMode, "none");
    assert.equal(none.activeCycle, null);
    assert.equal(none.selectedCycle, null);
    assert.equal(none.matchingActiveCycleCount, 0);

    const explicit = resolveAcademicCycleSelection(cycles, {
      now: new Date("2026-10-15T12:00:00.000Z"),
      explicitAcademicCycleId: "cyc-2025",
    });
    assert.equal(explicit.resolutionMode, "explicit");
    assert.equal(explicit.activeCycle?.id, "cyc-2026-fall");
    assert.equal(explicit.selectedCycle?.id, "cyc-2025");
  });

  it("integrates with listResults useActiveCycle and getResolvedAcademicCycles RBAC", async () => {
    const repo = new MockResultRepository(createMockFixtures());
    const head = { userId: "usr-head", role: "DEPARTMENT_HEAD" as const };

    const meta = await getResolvedAcademicCycles(
      { now: new Date("2026-10-01T00:00:00.000Z") },
      head,
      repo,
    );
    assert.equal(meta.activeCycle?.id, "cyc-2026");

    const activeOnly = await listResults(
      { useActiveCycle: true, page: 1, limit: 20 },
      head,
      repo,
      new Date("2026-10-01T00:00:00.000Z"),
    );
    assert.ok(activeOnly.items.length > 0);
    assert.ok(activeOnly.items.every((item) => item.academicCycleId === "cyc-2026"));

    // Explicit academicCycleId overrides useActiveCycle=true
    const explicitOverride = await listResults(
      { useActiveCycle: true, academicCycleId: "cyc-2025", page: 1, limit: 20 },
      head,
      repo,
      new Date("2026-10-01T00:00:00.000Z"),
    );
    assert.ok(explicitOverride.items.length > 0);
    assert.ok(explicitOverride.items.every((item) => item.academicCycleId === "cyc-2025"));

    // When no active cycle exists, useActiveCycle returns empty page safely
    const noActive = await listResults(
      { useActiveCycle: true, page: 1, limit: 20 },
      head,
      repo,
      new Date("2030-01-01T00:00:00.000Z"),
    );
    assert.equal(noActive.total, 0);
    assert.deepEqual(noActive.items, []);

    await assert.rejects(
      () =>
        getResolvedAcademicCycles(
          {},
          { userId: "usr-std", role: "STUDENT" },
          repo,
        ),
      /not authorized/,
    );
  });
});
