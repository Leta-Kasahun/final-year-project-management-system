import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from "../../../shared/exceptions/index.js";
import { createMockFixtures } from "../mocks/result.fixtures.js";
import { MockResultRepository } from "../repository/mock-result.repository.js";
import { RESULT_HISTORY_ACTION, RESULT_STATUS } from "../types/index.js";
import type { ResultActorContext } from "./result-authorization.js";
import { finalizeResult } from "./result-finalization.service.js";
import { updateDraftIndividualMark } from "./result-individual-mark.service.js";
import { getResultById, getResultHistory } from "./result-query.service.js";
import { validateFinalizationReadiness } from "./result-validation.service.js";

const examiner1: ResultActorContext = {
  userId: "exm-001",
  role: "EXAMINER_COMMITTEE",
  assignedDefenseIds: ["def-001", "def-002"],
};

const unassignedExaminer: ResultActorContext = {
  userId: "exm-unassigned",
  role: "EXAMINER_COMMITTEE",
  assignedDefenseIds: [],
};

const deptHead: ResultActorContext = {
  userId: "dept-001",
  role: "DEPARTMENT_HEAD",
};

const superAdmin: ResultActorContext = {
  userId: "admin-001",
  role: "SUPER_ADMIN",
};

const studentActor: ResultActorContext = {
  userId: "usr-std-001",
  role: "STUDENT",
};

describe("Module 10 Phase 3.2 — Finalization Services", () => {
  it("1-2. retrieves authorized draft result and rejects unauthorized retrieval", async () => {
    const repo = new MockResultRepository();
    const res = await getResultById("res-001", examiner1, repo);
    assert.equal(res.id, "res-001");

    await assert.rejects(
      () => getResultById("res-001", unassignedExaminer, repo),
      ForbiddenError,
    );
    await assert.rejects(
      () => getResultById("res-001", studentActor, repo),
      ForbiddenError,
    );
  });

  it("3-4. validates complete grading record and rejects incomplete record", async () => {
    const repo = new MockResultRepository();
    const ready = await validateFinalizationReadiness("res-001", examiner1, repo);
    assert.equal(ready.isReady, true);
    assert.equal(ready.calculatedTotal, 88);

    const incomplete = await validateFinalizationReadiness(
      "res-002",
      examiner1,
      repo,
    );
    assert.equal(incomplete.isReady, false);
    assert.deepEqual(incomplete.missingComponents, ["individual"]);
    assert.equal(incomplete.calculatedTotal, null);
  });

  it("allows Department Heads to validate without changing the record", async () => {
    const repo = new MockResultRepository();
    const before = await getResultById("res-001", deptHead, repo);

    const readiness = await validateFinalizationReadiness("res-001", deptHead, repo);

    assert.equal(readiness.isReady, true);
    assert.equal(readiness.calculatedTotal, 88);
    assert.deepEqual(await getResultById("res-001", deptHead, repo), before);
    assert.deepEqual(await getResultHistory("res-001", deptHead, repo), []);
    await assert.rejects(
      () => validateFinalizationReadiness("res-001", unassignedExaminer, repo),
      ForbiddenError,
    );
    await assert.rejects(
      () => validateFinalizationReadiness("res-001", studentActor, repo),
      ForbiddenError,
    );
  });

  it("5-11. updates draft individual mark (0, 20), rejects invalid/finalized/stale", async () => {
    const repo = new MockResultRepository();

    const zeroUpdated = await updateDraftIndividualMark(
      { resultId: "res-002", expectedVersion: 1, individualMark: 0 },
      examiner1,
      repo,
    );
    assert.equal(zeroUpdated.individualMark, 0);

    const maxUpdated = await updateDraftIndividualMark(
      { resultId: "res-002", expectedVersion: 2, individualMark: 20 },
      examiner1,
      repo,
    );
    assert.equal(maxUpdated.individualMark, 20);

    await assert.rejects(
      () =>
        updateDraftIndividualMark(
          { resultId: "res-002", expectedVersion: 3, individualMark: -1 },
          examiner1,
          repo,
        ),
      ValidationError,
    );

    await assert.rejects(
      () =>
        updateDraftIndividualMark(
          { resultId: "res-002", expectedVersion: 3, individualMark: 21 },
          examiner1,
          repo,
        ),
      ValidationError,
    );

    await assert.rejects(
      () =>
        updateDraftIndividualMark(
          { resultId: "res-002", expectedVersion: 1, individualMark: 15 },
          examiner1,
          repo,
        ),
      ConflictError,
    );

    const examiner2: ResultActorContext = {
      userId: "exm-002",
      role: "EXAMINER_COMMITTEE",
      assignedDefenseIds: ["def-003", "def-004"],
    };

    await assert.rejects(
      () =>
        updateDraftIndividualMark(
          { resultId: "res-003", expectedVersion: 2, individualMark: 10 },
          examiner2,
          repo,
        ),
      ConflictError,
    );
  });

  it("12-15. finalizes valid result, zero total, and 100 total", async () => {
    const repo = new MockResultRepository();
    const finalized = await finalizeResult(
      { resultId: "res-001", expectedVersion: 1 },
      examiner1,
      repo,
    );
    assert.equal(finalized.status, RESULT_STATUS.FINALIZED);
    assert.equal(finalized.totalMark, 88);
    assert.equal(finalized.finalizedById, examiner1.userId);
    assert.ok(finalized.finalizedAt);

    const examiner2: ResultActorContext = {
      userId: "exm-002",
      role: "EXAMINER_COMMITTEE",
      assignedDefenseIds: ["def-003", "def-004"],
    };

    // Zero total finalization
    const fixtures = createMockFixtures();
    const zeroResult = fixtures.results.find((r) => r.id === "res-003");
    if (zeroResult) {
      zeroResult.status = RESULT_STATUS.DRAFT;
      zeroResult.totalMark = null;
      zeroResult.version = 1;
    }
    const zeroRepo = new MockResultRepository(fixtures);
    const finalizedZero = await finalizeResult(
      { resultId: "res-003", expectedVersion: 1 },
      examiner2,
      zeroRepo,
    );
    assert.equal(finalizedZero.totalMark, 0);

    // 100 total finalization
    const maxFixtures = createMockFixtures();
    const maxResult = maxFixtures.results.find((r) => r.id === "res-004");
    if (maxResult) {
      maxResult.status = RESULT_STATUS.DRAFT;
      maxResult.totalMark = null;
      maxResult.version = 1;
    }
    const maxRepo = new MockResultRepository(maxFixtures);
    const finalizedMax = await finalizeResult(
      { resultId: "res-004", expectedVersion: 1 },
      examiner2,
      maxRepo,
    );
    assert.equal(finalizedMax.totalMark, 100);
  });

  it("16-18. rejects finalization when marks missing, defense incomplete, grade draft, or gradeId mismatched", async () => {
    const repo = new MockResultRepository();
    await assert.rejects(
      () => finalizeResult({ resultId: "res-002", expectedVersion: 1 }, examiner1, repo),
      ValidationError,
    );

    const incompleteFixtures = createMockFixtures();
    const upstreamIncomplete = incompleteFixtures.upstreamRecords.find(
      (u) => u.gradeId === "grd-001",
    );
    if (upstreamIncomplete) upstreamIncomplete.defenseStatus = "IN_PROGRESS";
    const incompleteDefenseRepo = new MockResultRepository(incompleteFixtures);
    const notCompletedReadiness = await validateFinalizationReadiness(
      "res-001",
      examiner1,
      incompleteDefenseRepo,
    );
    assert.equal(notCompletedReadiness.isReady, false);
    assert.ok(
      notCompletedReadiness.blockingReasons.includes(
        "Final defense has not been completed",
      ),
    );
    await assert.rejects(
      () =>
        finalizeResult(
          { resultId: "res-001", expectedVersion: 1 },
          examiner1,
          incompleteDefenseRepo,
        ),
      ValidationError,
    );

    const draftGradeFixtures = createMockFixtures();
    const upstreamDraft = draftGradeFixtures.upstreamRecords.find(
      (u) => u.gradeId === "grd-001",
    );
    if (upstreamDraft) upstreamDraft.sourceGradingStatus = "DRAFT";
    const draftGradeRepo = new MockResultRepository(draftGradeFixtures);
    const draftReadiness = await validateFinalizationReadiness(
      "res-001",
      examiner1,
      draftGradeRepo,
    );
    assert.equal(draftReadiness.isReady, false);
    assert.ok(
      draftReadiness.blockingReasons.includes(
        "Upstream student grade has not been submitted",
      ),
    );
    await assert.rejects(
      () =>
        finalizeResult(
          { resultId: "res-001", expectedVersion: 1 },
          examiner1,
          draftGradeRepo,
        ),
      ValidationError,
    );

    const mismatchFixtures = createMockFixtures();
    const upstreamMismatch = mismatchFixtures.upstreamRecords.find(
      (u) => u.gradeId === "grd-001",
    );
    if (upstreamMismatch) upstreamMismatch.defenseRecordId = "def-999";
    const mismatchRepo = new MockResultRepository(mismatchFixtures);
    await assert.rejects(
      () =>
        finalizeResult(
          { resultId: "res-001", expectedVersion: 1 },
          examiner1,
          mismatchRepo,
        ),
      ConflictError,
    );
  });

  it("19-21. rejects unauthorized role, unassigned examiner, and Super Admin", async () => {
    const repo = new MockResultRepository();
    await assert.rejects(
      () => finalizeResult({ resultId: "res-001", expectedVersion: 1 }, studentActor, repo),
      ForbiddenError,
    );
    await assert.rejects(
      () =>
        finalizeResult(
          { resultId: "res-001", expectedVersion: 1 },
          unassignedExaminer,
          repo,
        ),
      ForbiddenError,
    );
    await assert.rejects(
      () => finalizeResult({ resultId: "res-001", expectedVersion: 1 }, superAdmin, repo),
      ForbiddenError,
    );
  });

  it("22-28. handles duplicate, stale result/source versions, concurrency, snapshot & history", async () => {
    const repo = new MockResultRepository();

    // Concurrent finalization: one succeeds, one fails with ConflictError
    const [first, second] = await Promise.allSettled([
      finalizeResult({ resultId: "res-001", expectedVersion: 1 }, examiner1, repo),
      finalizeResult({ resultId: "res-001", expectedVersion: 1 }, examiner1, repo),
    ]);
    const fulfilled = [first, second].filter((r) => r.status === "fulfilled");
    const rejected = [first, second].filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.ok(rejected[0]?.reason instanceof ConflictError);

    // Duplicate finalization
    await assert.rejects(
      () => finalizeResult({ resultId: "res-001", expectedVersion: 2 }, examiner1, repo),
      ConflictError,
    );

    // Stale source grading version
    const staleFixtures = createMockFixtures();
    const upstream = staleFixtures.upstreamRecords.find(
      (u) => u.gradeId === "grd-001",
    );
    if (upstream) upstream.gradeVersion = 99;
    const staleRepo = new MockResultRepository(staleFixtures);
    const staleReadiness = await validateFinalizationReadiness(
      "res-001",
      examiner1,
      staleRepo,
    );
    assert.equal(staleReadiness.isReady, false);
    assert.ok(
      staleReadiness.blockingReasons.includes(
        "Source grading record version is stale",
      ),
    );
    await assert.rejects(
      () =>
        finalizeResult(
          { resultId: "res-001", expectedVersion: 1 },
          examiner1,
          staleRepo,
        ),
      ConflictError,
    );
    const unchanged = await staleRepo.findById("res-001");
    assert.equal(unchanged?.status, RESULT_STATUS.DRAFT);

    // History recorded
    const history = await getResultHistory("res-001", examiner1, repo);
    assert.equal(history.length, 1);
    assert.equal(history[0]?.action, RESULT_HISTORY_ACTION.FINALIZED);
  });

  it("29-30. retrieves authorized history and rejects unauthorized history access", async () => {
    const repo = new MockResultRepository();
    const history = await getResultHistory("res-003", deptHead, repo);
    assert.equal(history.length, 1);

    await assert.rejects(
      () => getResultHistory("res-003", studentActor, repo),
      ForbiddenError,
    );
  });

  it("finalizes each student independently within a shared multi-student defense", async () => {
    const repo = new MockResultRepository();
    const secondGrade = await repo.findUpstreamGradingRecordByGradeId("grd-001b");
    assert.ok(secondGrade);
    await repo.createDraftResult({
      id: "res-001b",
      upstream: secondGrade,
      actorId: examiner1.userId,
    });

    const firstFinalized = await finalizeResult(
      { resultId: "res-001", expectedVersion: 1 },
      examiner1,
      repo,
    );
    const secondFinalized = await finalizeResult(
      { resultId: "res-001b", expectedVersion: 1 },
      examiner1,
      repo,
    );

    assert.equal(firstFinalized.defenseRecordId, "def-001");
    assert.equal(secondFinalized.defenseRecordId, "def-001");
    assert.equal(firstFinalized.gradeId, "grd-001");
    assert.equal(secondFinalized.gradeId, "grd-001b");
    assert.equal(firstFinalized.totalMark, 88);
    assert.equal(secondFinalized.totalMark, 89);
  });
});
