import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import express from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import { errorHandler, notFoundHandler, validate } from "../../../middlewares/index.js";
import { ConflictError } from "../../../shared/exceptions/index.js";
import { createResultController } from "../controllers/result.controller.js";
import { createMockFixtures } from "../mocks/result.fixtures.js";
import { MockResultRepository } from "../repository/mock-result.repository.js";
import { ingestResultsBodySchema } from "../schemas/result-request.schema.js";
import type { ResultActorContext } from "./result-authorization.js";
import { finalizeResult } from "./result-finalization.service.js";
import { updateDraftIndividualMark } from "./result-individual-mark.service.js";
import { ingestEligibleDefenseResults } from "./result-ingestion.service.js";

function buildIngestFixtureBundle() {
  const base = createMockFixtures();
  // Remove pre-seeded res-003 so grd-003 (def-003, exm-002) is un-ingested.
  base.results = base.results.filter((r) => r.id !== "res-003");
  return base;
}

describe("Module 10 Result Ingestion Service (Phase 4.4)", () => {
  it("ingests a single submitted grade on a completed defense and preserves sourceGradeVersion", async () => {
    const repo = new MockResultRepository(buildIngestFixtureBundle());
    const exm2: ResultActorContext = { userId: "exm-002", role: "EXAMINER_COMMITTEE" };

    const summary = await ingestEligibleDefenseResults(
      { defenseRecordId: "def-003" },
      exm2,
      repo,
    );

    assert.equal(summary.scanned, 1);
    assert.equal(summary.eligible, 1);
    assert.equal(summary.created, 1);
    assert.equal(summary.alreadyExists, 0);
    assert.equal(summary.skipped, 0);
    assert.equal(summary.failed, 0);

    const created = await repo.findByGradeId("grd-003");
    assert.ok(created);
    assert.equal(created.status, "DRAFT");
    assert.equal(created.totalMark, null);
    assert.equal(created.sourceGradeVersion, 1);
    assert.equal(created.documentationMark, 0);

    const history = await repo.findHistoryByResultId(created.id);
    assert.equal(history.length, 1);
    assert.equal(history[0]?.action, "CREATED");
    assert.equal(history[0]?.actorId, "exm-002");
  });

  it("ingests multi-student defenses without overwriting existing DRAFT or FINALIZED results", async () => {
    const repo = new MockResultRepository(createMockFixtures());
    const exm1: ResultActorContext = { userId: "exm-001", role: "EXAMINER_COMMITTEE" };
    const exm2: ResultActorContext = { userId: "exm-002", role: "EXAMINER_COMMITTEE" };

    // Modify existing DRAFT res-001 before ingestion
    const edited = await updateDraftIndividualMark(
      { resultId: "res-001", expectedVersion: 1, individualMark: 12 },
      exm1,
      repo,
    );
    assert.equal(edited.version, 2);

    const def1Summary = await ingestEligibleDefenseResults(
      { defenseRecordId: "def-001" },
      exm1,
      repo,
    );
    assert.equal(def1Summary.scanned, 2);
    assert.equal(def1Summary.eligible, 2);
    assert.equal(def1Summary.alreadyExists, 1);
    assert.equal(def1Summary.created, 1);

    const afterR1 = await repo.findById("res-001");
    assert.equal(afterR1?.individualMark, 12);
    assert.equal(afterR1?.version, 2);

    // Finalize grd-001b and ensure re-ingestion keeps FINALIZED untouched
    const r1b = await repo.findByGradeId("grd-001b");
    assert.ok(r1b);
    const finalizedR1b = await finalizeResult(
      { resultId: r1b.id, expectedVersion: r1b.version },
      exm1,
      repo,
    );

    const repeat = await ingestEligibleDefenseResults(
      { defenseRecordId: "def-001" },
      exm1,
      repo,
    );
    assert.equal(repeat.created, 0);
    assert.equal(repeat.alreadyExists, 2);

    const afterRepeatFinalized = await repo.findById(finalizedR1b.id);
    assert.equal(afterRepeatFinalized?.status, "FINALIZED");
    assert.equal(afterRepeatFinalized?.version, finalizedR1b.version);
    assert.equal(afterRepeatFinalized?.totalMark, finalizedR1b.totalMark);

    // Finalized res-004 remains untouched
    const def4Repeat = await ingestEligibleDefenseResults(
      { defenseRecordId: "def-004" },
      exm2,
      repo,
    );
    assert.equal(def4Repeat.alreadyExists, 1);
    assert.equal((await repo.findById("res-004"))?.sourceGradeVersion, 2);
  });

  it("skips IN_PROGRESS defenses, DRAFT grades, missing components, invalid marks, and mismatched/inactive student sources", async () => {
    const bundle = createMockFixtures();
    bundle.results = [];
    bundle.examinerAssignments.push({
      examinerId: "exm-001",
      defenseRecordId: "def-edge",
      isAssigned: true,
    });
    const baseUpstream = bundle.upstreamRecords[0]!;
    bundle.upstreamRecords = [
      { ...baseUpstream, gradeId: "grd-inprog", defenseRecordId: "def-edge", defenseStatus: "IN_PROGRESS" },
      { ...baseUpstream, gradeId: "grd-draft", defenseRecordId: "def-edge", studentProfileId: "s-2", studentUserId: "u-2", sourceGradingStatus: "DRAFT" },
      { ...baseUpstream, gradeId: "grd-missing", defenseRecordId: "def-edge", studentProfileId: "s-3", studentUserId: "u-3", proposalMark: null },
      { ...baseUpstream, gradeId: "grd-invalid-score", defenseRecordId: "def-edge", studentProfileId: "s-4", studentUserId: "u-4", documentationMark: 35 },
      { ...baseUpstream, gradeId: "grd-bad-cycle", defenseRecordId: "def-edge", studentProfileId: "s-5", studentUserId: "u-5", defenseAcademicCycleId: "other-cyc" },
      { ...baseUpstream, gradeId: "grd-inactive", defenseRecordId: "def-edge", studentProfileId: "s-6", studentUserId: "u-6", studentIsActive: false },
      { ...baseUpstream, gradeId: "grd-bad-role", defenseRecordId: "def-edge", studentProfileId: "s-7", studentUserId: "u-7", studentRole: "ADVISOR" },
    ];

    const repo = new MockResultRepository(bundle);
    const exm1: ResultActorContext = { userId: "exm-001", role: "EXAMINER_COMMITTEE" };
    const summary = await ingestEligibleDefenseResults(
      { defenseRecordId: "def-edge" },
      exm1,
      repo,
    );

    assert.equal(summary.scanned, 7);
    assert.equal(summary.eligible, 0);
    assert.equal(summary.created, 0);
    assert.equal(summary.skipped, 7);
    assert.match(summary.items[0]?.reason ?? "", /IN_PROGRESS/);
    assert.match(summary.items[1]?.reason ?? "", /DRAFT/);
    assert.match(summary.items[2]?.reason ?? "", /proposal/);
    assert.match(summary.items[5]?.reason ?? "", /inactive/);
    assert.match(summary.items[6]?.reason ?? "", /STUDENT/);
  });

  it("handles concurrent P2002/ConflictError races safely and isolates partial student failures", async () => {
    const bundle = createMockFixtures();
    bundle.results = [];
    const u1 = { ...bundle.upstreamRecords[0]!, gradeId: "grd-c1", studentProfileId: "sp-1", studentUserId: "su-1" };
    const u2 = { ...bundle.upstreamRecords[0]!, gradeId: "grd-c2", studentProfileId: "sp-2", studentUserId: "su-2" };
    const u3 = { ...bundle.upstreamRecords[0]!, gradeId: "grd-c3", studentProfileId: "sp-3", studentUserId: "su-3" };
    bundle.upstreamRecords = [u1, u2, u3];

    const repo = new MockResultRepository(bundle);
    const origCreate = repo.createDraftResult.bind(repo);
    let racedOnce = false;

    const racedRepo = Object.assign(Object.create(Object.getPrototypeOf(repo)), repo, {
      async createDraftResult(input: Parameters<typeof repo.createDraftResult>[0]) {
        if (input.upstream.gradeId === "grd-c1" && !racedOnce) {
          racedOnce = true;
          // Simulate concurrent request committing before this transaction finishes
          await origCreate(input);
          throw new ConflictError("Duplicate key P2002 simulation");
        }
        if (input.upstream.gradeId === "grd-c2") {
          throw new ConflictError("Student already has a result in this academic cycle");
        }
        return origCreate(input);
      },
    }) as MockResultRepository;

    const summary = await ingestEligibleDefenseResults(
      { defenseRecordId: "def-001" },
      { userId: "exm-001", role: "EXAMINER_COMMITTEE" },
      racedRepo,
    );

    assert.equal(summary.scanned, 3);
    assert.equal(summary.eligible, 3);
    assert.equal(summary.alreadyExists, 1);
    assert.equal(summary.failed, 1);
    assert.equal(summary.created, 1);
    assert.ok(await racedRepo.findByGradeId("grd-c1"));
    assert.equal(await racedRepo.findByGradeId("grd-c2"), null);
    assert.ok(await racedRepo.findByGradeId("grd-c3"));
  });
});

describe("Module 10 Ingestion API Authorization & Validation (Phase 4.4)", () => {
  let server: http.Server;
  let baseUrl = "";
  let activeUser: { id: string; username: string; role: string } | null = null;

  before(async () => {
    const repo = new MockResultRepository(createMockFixtures());
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      if (activeUser) {
        req.user = {
          id: activeUser.id,
          username: activeUser.username,
          role: activeUser.role as UserRole,
          firstLoginCompleted: true,
        };
      }
      next();
    });

    const controller = createResultController(repo, { isMockMode: true });
    app.post(
      "/api/v1/results/ingest",
      validate({ body: ingestResultsBodySchema }),
      controller.ingestResults,
    );
    app.use(notFoundHandler);
    app.use(errorHandler);

    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1/results/ingest`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  it("denies unauthorized roles (STUDENT, SUPER_ADMIN, ADVISOR, PROPOSAL_COMMITTEE) and unassigned examiners", async () => {
    for (const role of ["STUDENT", "SUPER_ADMIN", "ADVISOR", "PROPOSAL_COMMITTEE"]) {
      activeUser = { id: `usr-${role}`, username: role.toLowerCase(), role };
      const res = await fetch(baseUrl, { method: "POST" });
      assert.equal(res.status, 403, `Expected 403 for role ${role}`);
    }

    activeUser = { id: "usr-unassigned", username: "unknown_examiner", role: "EXAMINER_COMMITTEE" };
    const forbiddenRes = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ defenseRecordId: "def-001" }),
    });
    assert.equal(forbiddenRes.status, 403);

    // Unfiltered ingest by unassigned examiner leaks nothing
    const emptyRes = await fetch(baseUrl, { method: "POST" });
    assert.equal(emptyRes.status, 200);
    const emptyBody = (await emptyRes.json()) as { data: { scanned: number } };
    assert.equal(emptyBody.data.scanned, 0);
  });

  it("allows DEPARTMENT_HEAD to trigger department-wide ingestion safely and enforces 404 on missing defense", async () => {
    activeUser = { id: "usr-head", username: "depthead", role: "DEPARTMENT_HEAD" };

    const missingDefRes = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ defenseRecordId: "def-nonexistent" }),
    });
    assert.equal(missingDefRes.status, 404);

    // Department Head ingests across all examiners (both def-001/exm-001 and def-004/exm-002)
    const deptWide = await fetch(baseUrl, { method: "POST" });
    assert.equal(deptWide.status, 200);
    const deptBody = (await deptWide.json()) as {
      data: { scanned: number; created: number; alreadyExists: number };
    };
    assert.ok(deptBody.data.scanned >= 4);
    assert.ok(deptBody.data.created >= 1);
  });

  it("rejects client-supplied examinerId and completes idempotent ingest for assigned examiner", async () => {
    activeUser = { id: "usr-exm-1", username: "examiner1", role: "EXAMINER_COMMITTEE" };

    const badRes = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ examinerId: "exm-002" }),
    });
    assert.equal(badRes.status, 400);

    const first = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ defenseRecordId: "def-001" }),
    });
    assert.equal(first.status, 200);
    const firstBody = (await first.json()) as {
      data: { created: number; alreadyExists: number };
    };
    assert.equal(firstBody.data.created, 0);
    assert.equal(firstBody.data.alreadyExists, 2);

    const second = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ defenseRecordId: "def-001" }),
    });
    assert.equal(second.status, 200);
    const secondBody = (await second.json()) as {
      data: { created: number; alreadyExists: number };
    };
    assert.equal(secondBody.data.created, 0);
    assert.equal(secondBody.data.alreadyExists, 2);
  });
});
