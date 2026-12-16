import { beforeEach, describe, expect, test, vi } from "vitest";

vi.hoisted(() => {
  process.env.DATABASE_URL ??=
    "postgresql://postgres:postgres@localhost:5432/fypms_test";
  process.env.JWT_ACCESS_SECRET ??=
    "test-access-secret-must-be-at-least-32-chars";
  process.env.JWT_REFRESH_SECRET ??=
    "test-refresh-secret-must-be-at-least-32-chars";
});

import { DefenseStatus, UserRole } from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../../shared/index.js";
import {
  defenseMutationRepository,
  defenseQueryRepository,
} from "../repository/index.js";
import {
  defenseContractService,
  defenseService,
} from "../services/index.js";
import type { DefenseRequestContext } from "../types/index.js";

const examinerCtx: DefenseRequestContext = {
  actorId: "examiner-user-1",
  actorRole: UserRole.EXAMINER_COMMITTEE,
  ipAddress: "127.0.0.1",
  userAgent: "vitest",
};

const deptHeadCtx: DefenseRequestContext = {
  actorId: "dept-head-1",
  actorRole: UserRole.DEPARTMENT_HEAD,
  ipAddress: "127.0.0.1",
  userAgent: "vitest",
};

describe("Module 8 Service Business Rules (Mocked Repositories)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test("createDefense throws NotFoundError if project group is missing or inactive", async () => {
    vi.spyOn(
      defenseQueryRepository,
      "findGroupForDefenseCreation",
    ).mockResolvedValue(null);

    await expect(
      defenseService.createDefense({ groupId: "group-1" }, examinerCtx),
    ).rejects.toThrow(NotFoundError);
  });

  test("createDefense rejects group without an approved project title", async () => {
    vi.spyOn(
      defenseQueryRepository,
      "findGroupForDefenseCreation",
    ).mockResolvedValue({
      id: "group-1",
      name: "Group Alpha",
      academicCycleId: "cycle-1",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      members: [{ studentId: "st-1" }],
      titleRounds: [],
      defenseRecords: [],
    });

    await expect(
      defenseService.createDefense({ groupId: "group-1" }, examinerCtx),
    ).rejects.toThrow(BadRequestError);
  });

  test("createDefense throws ConflictError if group already has a non-cancelled defense", async () => {
    vi.spyOn(
      defenseQueryRepository,
      "findGroupForDefenseCreation",
    ).mockResolvedValue({
      id: "group-1",
      name: "Group Alpha",
      academicCycleId: "cycle-1",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      members: [{ studentId: "st-1" }],
      titleRounds: [{ decision: { selectedTitleId: "title-1" } } as never],
      defenseRecords: [{ id: "def-existing", status: DefenseStatus.SCHEDULED }],
    });

    await expect(
      defenseService.createDefense({ groupId: "group-1" }, examinerCtx),
    ).rejects.toThrow(ConflictError);
  });

  test("createDefense validates assigned examiner role and defaults examinerId for EXAMINER_COMMITTEE", async () => {
    vi.spyOn(
      defenseQueryRepository,
      "findGroupForDefenseCreation",
    ).mockResolvedValue({
      id: "group-1",
      name: "Group Alpha",
      academicCycleId: "cycle-1",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      members: [{ studentId: "st-1" }, { studentId: "st-2" }],
      titleRounds: [{ decision: { selectedTitleId: "title-1" } } as never],
      defenseRecords: [],
    });

    vi.spyOn(
      defenseQueryRepository,
      "findExaminerUserById",
    ).mockResolvedValue({
      id: "advisor-1",
      role: UserRole.ADVISOR,
      isActive: true,
    });

    await expect(
      defenseService.createDefense(
        { groupId: "group-1", examinerId: "advisor-1" },
        deptHeadCtx,
      ),
    ).rejects.toThrow(BadRequestError);

    const createSpy = vi
      .spyOn(defenseMutationRepository, "createDefense")
      .mockResolvedValue({
        id: "def-1",
        groupId: "group-1",
        academicCycleId: "cycle-1",
        approvedTitleId: "title-1",
        examinerId: examinerCtx.actorId,
        createdById: examinerCtx.actorId,
        defenseDate: null,
        venue: "Room 101",
        status: DefenseStatus.SCHEDULED,
        notes: null,
        completedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        academicCycle: { id: "cycle-1", name: "2026/2027" },
        group: {
          id: "group-1",
          name: "Group Alpha",
          members: [],
          advisorAssignments: [],
          documents: [],
          repositoryReference: null,
        },
        approvedTitle: {
          id: "title-1",
          title: "FYPMS",
          description: "Desc",
          fileName: null,
          filePath: null,
        },
        examiner: {
          id: examinerCtx.actorId,
          firstName: "Kebede",
          lastName: "Examiner",
          username: "examiner1",
          studentId: null,
        },
        createdBy: {
          id: examinerCtx.actorId,
          firstName: "Kebede",
          lastName: "Examiner",
          username: "examiner1",
          studentId: null,
        },
        grades: [],
        history: [],
      });

    vi.spyOn(
      defenseQueryRepository,
      "findLatestProposalForGroup",
    ).mockResolvedValue(null);

    const result = await defenseService.createDefense(
      { groupId: "group-1", venue: "Room 101" },
      examinerCtx,
    );

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        groupId: "group-1",
        examinerId: examinerCtx.actorId,
        studentIds: ["st-1", "st-2"],
      }),
    );
    expect(result.status).toBe(DefenseStatus.SCHEDULED);
  });

  test("defenseContractService throws NotFoundError for unknown defense ID", async () => {
    vi.spyOn(defenseQueryRepository, "findDefenseById").mockResolvedValue(null);

    await expect(
      defenseContractService.getGradingInputsByDefenseId("missing-def"),
    ).rejects.toThrow(NotFoundError);
  });
});
