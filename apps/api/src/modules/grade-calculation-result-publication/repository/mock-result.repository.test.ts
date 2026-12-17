import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ConflictError,
  NotFoundError,
} from "../../../shared/exceptions/index.js";
import { RESULT_HISTORY_ACTION, RESULT_STATUS } from "../types/index.js";
import { MockResultRepository } from "./mock-result.repository.js";

describe("MockResultRepository (Module 10 — Phase 3.1)", () => {
  it("retrieves an existing result by ID", async () => {
    const repo = new MockResultRepository();
    const res = await repo.findById("res-001");
    assert.ok(res);
    assert.equal(res.id, "res-001");
    assert.equal(res.studentName, "Dawit Mekonnen");
  });

  it("returns null for a nonexistent result", async () => {
    const repo = new MockResultRepository();
    const res = await repo.findById("res-does-not-exist");
    assert.equal(res, null);
  });

  it("lists all results with deterministic ordering and pagination", async () => {
    const repo = new MockResultRepository();
    const page1 = await repo.listResults({ page: 1, limit: 2 });
    const page2 = await repo.listResults({ page: 2, limit: 2 });

    assert.equal(page1.total, 4);
    assert.equal(page1.totalPages, 2);
    assert.equal(page1.items.length, 2);
    assert.equal(page2.items.length, 2);
    assert.notEqual(page1.items[0]?.id, page2.items[0]?.id);
  });

  it("filters by status, academicCycleId, groupId, and search", async () => {
    const repo = new MockResultRepository();

    const drafts = await repo.listResults({ status: RESULT_STATUS.DRAFT });
    assert.equal(drafts.total, 2);

    const cyc2025 = await repo.listResults({ academicCycleId: "cyc-2025" });
    assert.equal(cyc2025.total, 1);
    assert.equal(cyc2025.items[0]?.id, "res-004");

    const grp1 = await repo.listResults({ groupId: "grp-001" });
    assert.equal(grp1.total, 1);

    const search = await repo.listResults({ search: "meron" });
    assert.equal(search.total, 1);
    assert.equal(search.items[0]?.id, "res-002");
  });

  it("preserves zero marks and missing (null) marks", async () => {
    const repo = new MockResultRepository();
    const zeroRes = await repo.findById("res-003");
    const missingRes = await repo.findById("res-002");

    assert.equal(zeroRes?.documentationMark, 0);
    assert.equal(zeroRes?.totalMark, 0);
    assert.equal(missingRes?.individualMark, null);
    assert.equal(missingRes?.totalMark, null);
  });

  it("supports one defense with multiple students, distinct gradeIds, and separate student identifiers", async () => {
    const repo = new MockResultRepository();
    const defenseGrades = await repo.listUpstreamGradingRecordsByDefenseId("def-001");
    assert.equal(defenseGrades.length, 2);

    const firstGrade = defenseGrades[0];
    const secondGrade = defenseGrades[1];
    assert.ok(firstGrade && secondGrade);
    assert.equal(firstGrade.defenseRecordId, "def-001");
    assert.equal(secondGrade.defenseRecordId, "def-001");
    assert.notEqual(firstGrade.gradeId, secondGrade.gradeId);
    assert.notEqual(firstGrade.studentProfileId, secondGrade.studentProfileId);
    assert.notEqual(firstGrade.studentUserId, secondGrade.studentUserId);
    assert.notEqual(firstGrade.universityStudentId, secondGrade.universityStudentId);

    // Second student in the same defense can have their own result created
    const createdSecond = await repo.createDraftResult({
      id: "res-001b",
      upstream: secondGrade,
      actorId: "exm-001",
    });
    assert.equal(createdSecond.gradeId, secondGrade.gradeId);
    assert.equal(createdSecond.defenseRecordId, "def-001");

    const allForDefense = await repo.findAllByDefenseRecordId("def-001");
    assert.equal(allForDefense.length, 2);
    assert.equal((await repo.findByGradeId(firstGrade.gradeId))?.id, "res-001");
    assert.equal((await repo.findByGradeId(secondGrade.gradeId))?.id, "res-001b");
    assert.equal(
      (await repo.findByDefenseAndStudentProfile("def-001", secondGrade.studentProfileId))?.id,
      "res-001b",
    );
  });

  it("prevents duplicate result records for the same gradeId or student cycle", async () => {
    const repo = new MockResultRepository();
    const upstream = await repo.findUpstreamGradingRecordByGradeId("grd-001");
    assert.ok(upstream);

    await assert.rejects(
      () =>
        repo.createDraftResult({
          id: "res-dup",
          upstream,
          actorId: "exm-001",
        }),
      ConflictError,
    );
  });

  it("updates draft individual mark and appends history", async () => {
    const repo = new MockResultRepository();
    const updated = await repo.updateDraftIndividualMark({
      resultId: "res-002",
      expectedVersion: 1,
      individualMark: 16,
      actorId: "exm-001",
    });

    assert.equal(updated.individualMark, 16);
    assert.equal(updated.version, 2);

    const history = await repo.findHistoryByResultId("res-002");
    assert.equal(history.length, 1);
    assert.equal(history[0]?.action, RESULT_HISTORY_ACTION.DRAFT_UPDATED);
  });

  it("rejects stale versions and preserves state on failure", async () => {
    const repo = new MockResultRepository();
    await assert.rejects(
      () =>
        repo.finalizeResultAtomically({
          resultId: "res-001",
          expectedVersion: 99,
          documentationMark: 25,
          implementationMark: 28,
          proposalMark: 17,
          individualMark: 18,
          totalMark: 88,
          actorId: "exm-001",
        }),
      ConflictError,
    );

    const unchanged = await repo.findById("res-001");
    assert.equal(unchanged?.status, RESULT_STATUS.DRAFT);
    assert.equal(unchanged?.version, 1);
  });

  it("rejects unsupported transitions and protects finalized records", async () => {
    const repo = new MockResultRepository();
    await assert.rejects(
      () =>
        repo.updateDraftIndividualMark({
          resultId: "res-003",
          expectedVersion: 2,
          individualMark: 10,
          actorId: "exm-002",
        }),
      ConflictError,
    );

    await assert.rejects(
      () =>
        repo.updateDraftIndividualMark({
          resultId: "nonexistent",
          expectedVersion: 1,
          individualMark: 10,
          actorId: "exm-001",
        }),
      NotFoundError,
    );
  });

  it("atomically finalizes a draft result and prevents history/object mutation", async () => {
    const repo = new MockResultRepository();
    const finalized = await repo.finalizeResultAtomically({
      resultId: "res-001",
      expectedVersion: 1,
      documentationMark: 25,
      implementationMark: 28,
      proposalMark: 17,
      individualMark: 18,
      totalMark: 88,
      actorId: "exm-001",
    });

    assert.equal(finalized.status, RESULT_STATUS.FINALIZED);
    assert.equal(finalized.totalMark, 88);
    assert.equal(finalized.version, 2);

    // Mutate returned object and verify internal state is unaffected
    finalized.totalMark = 0;
    const refetched = await repo.findById("res-001");
    assert.equal(refetched?.totalMark, 88);

    const history = await repo.findHistoryByResultId("res-001");
    assert.equal(history.length, 1);
    assert.equal(history[0]?.action, RESULT_HISTORY_ACTION.FINALIZED);
  });

  it("isolates separate repository instances", async () => {
    const repoA = new MockResultRepository();
    const repoB = new MockResultRepository();

    await repoA.finalizeResultAtomically({
      resultId: "res-001",
      expectedVersion: 1,
      documentationMark: 25,
      implementationMark: 28,
      proposalMark: 17,
      individualMark: 18,
      totalMark: 88,
      actorId: "exm-001",
    });

    const fromB = await repoB.findById("res-001");
    assert.equal(fromB?.status, RESULT_STATUS.DRAFT);
  });

  it("exposes examiner assignment scope via IExaminerAssignmentReader and handles nullable universityStudentId", async () => {
    const repo = new MockResultRepository();
    assert.equal(await repo.isExaminerAssignedToDefense("exm-001", "def-001"), true);
    assert.equal(await repo.isExaminerAssignedToDefense("exm-unassigned", "def-001"), false);
    assert.deepEqual(await repo.listAssignedDefenseIds("exm-001"), ["def-001", "def-002"]);

    const scope = await repo.getExaminerAssignmentScope("exm-001", "def-001");
    assert.deepEqual(scope, {
      examinerUserId: "exm-001",
      defenseRecordId: "def-001",
      assignedViaDefense: true,
      assignedViaGrade: true,
      isAssigned: true,
    });
    assert.equal(await repo.getExaminerAssignmentScope("exm-unassigned", "def-001"), null);

    const upstream = await repo.findUpstreamGradingRecordByGradeId("grd-001b");
    assert.ok(upstream);
    upstream.universityStudentId = null;
    const created = await repo.createDraftResult({
      id: "res-null-uid",
      upstream,
      actorId: "exm-001",
    });
    assert.equal(created.universityStudentId, null);
    assert.equal(created.studentProfileId, "std-prof-001b");
    assert.equal(created.studentUserId, "usr-std-001b");
  });
});
