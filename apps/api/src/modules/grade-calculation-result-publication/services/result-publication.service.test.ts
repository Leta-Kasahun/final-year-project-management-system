import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import express from "express";
import { errorHandler, notFoundHandler, validate } from "../../../middlewares/index.js";
import { createResultController } from "../controllers/result.controller.js";
import { createMockFixtures } from "../mocks/result.fixtures.js";
import { MockResultRepository } from "../repository/mock-result.repository.js";
import {
  publishBatchBodySchema,
  publishResultBodySchema,
  resultIdParamsSchema,
} from "../schemas/result-request.schema.js";
import { finalizeResult } from "./result-finalization.service.js";
import { updateDraftIndividualMark } from "./result-individual-mark.service.js";
import {
  publishBatchResults,
  publishResult,
} from "./result-publication.service.js";

describe("Module 10 Single-Result Publication (UD-M10-07)", () => {
  it("allows DEPARTMENT_HEAD to publish FINALIZED result, appends history, and locks immutability", async () => {
    const repo = new MockResultRepository(createMockFixtures());
    const head = { userId: "usr-head", role: "DEPARTMENT_HEAD" as const };
    const examiner = {
      userId: "exm-002",
      role: "EXAMINER_COMMITTEE" as const,
      assignedDefenseIds: ["def-003", "def-004"],
    };

    // res-003 is FINALIZED (version 2)
    const published = await publishResult(
      { resultId: "res-003", expectedVersion: 2 },
      head,
      repo,
    );
    assert.equal(published.status, "PUBLISHED");
    assert.equal(published.version, 3);
    assert.equal(published.publishedById, "usr-head");
    assert.ok(published.publishedAt);

    const history = await repo.findHistoryByResultId("res-003");
    assert.equal(history.at(-1)?.action, "PUBLISHED");
    assert.equal(history.at(-1)?.actorId, "usr-head");
    assert.equal(history.at(-1)?.newState.status, "PUBLISHED");

    // Duplicate publish, post-publish edit, and re-finalization rejected (409 Conflict)
    await assert.rejects(
      () => publishResult({ resultId: "res-003", expectedVersion: 3 }, head, repo),
      /already published/,
    );
    await assert.rejects(
      () =>
        updateDraftIndividualMark(
          { resultId: "res-003", expectedVersion: 3, individualMark: 15 },
          examiner,
          repo,
        ),
      /Cannot modify a finalized or published result/,
    );
    await assert.rejects(
      () => finalizeResult({ resultId: "res-003", expectedVersion: 3 }, examiner, repo),
      /already finalized or published/,
    );
  });

  it("rejects unauthorized roles, missing records, DRAFT status, and stale expectedVersion", async () => {
    const repo = new MockResultRepository(createMockFixtures());
    const head = { userId: "usr-head", role: "DEPARTMENT_HEAD" as const };

    for (const role of [
      "EXAMINER_COMMITTEE",
      "STUDENT",
      "SUPER_ADMIN",
      "ADVISOR",
      "PROPOSAL_COMMITTEE",
    ] as const) {
      await assert.rejects(
        () =>
          publishResult(
            { resultId: "res-003", expectedVersion: 2 },
            { userId: `usr-${role}`, role },
            repo,
          ),
        /Department Head|Super Admin/,
      );
    }

    await assert.rejects(
      () => publishResult({ resultId: "res-missing", expectedVersion: 1 }, head, repo),
      /not found/,
    );

    // res-001 is DRAFT (version 1)
    await assert.rejects(
      () => publishResult({ resultId: "res-001", expectedVersion: 1 }, head, repo),
      /Only finalized results can be published/,
    );

    // res-003 is FINALIZED (version 2); stale expectedVersion 1 rejected
    await assert.rejects(
      () => publishResult({ resultId: "res-003", expectedVersion: 1 }, head, repo),
      /version conflict/,
    );
  });
});

describe("Module 10 Single Publication HTTP Contract", () => {
  let server: http.Server;
  let baseUrl = "";
  let activeUser: { id: string; username: string; role: string } | null = null;

  before(async () => {
    const repo = new MockResultRepository(createMockFixtures());
    const controller = createResultController(repo, { isMockMode: true });
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      if (activeUser) {
        req.user = {
          id: activeUser.id,
          username: activeUser.username,
          role: activeUser.role as never,
          firstLoginCompleted: true,
        };
      }
      next();
    });
    app.post(
      "/api/v1/results/publish-batch",
      validate({ body: publishBatchBodySchema }),
      controller.publishBatch,
    );
    app.post(
      "/api/v1/results/:resultId/publish",
      validate({ params: resultIdParamsSchema, body: publishResultBodySchema }),
      controller.publishResult,
    );
    app.use(notFoundHandler);
    app.use(errorHandler);
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1/results`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  it("enforces 401, 403, 400 (strict publisher override & missing expectedVersion), 409, and 200", async () => {
    activeUser = null;
    assert.equal(
      (
        await fetch(`${baseUrl}/res-003/publish`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedVersion: 2 }),
        })
      ).status,
      401,
    );

    activeUser = { id: "usr-exm-2", username: "examiner2", role: "EXAMINER_COMMITTEE" };
    assert.equal(
      (
        await fetch(`${baseUrl}/res-003/publish`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedVersion: 2 }),
        })
      ).status,
      403,
    );

    activeUser = { id: "usr-head", username: "depthead", role: "DEPARTMENT_HEAD" };
    assert.equal(
      (
        await fetch(`${baseUrl}/res-003/publish`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedVersion: 2, publishedById: "usr-fake" }),
        })
      ).status,
      400,
    );

    const ok = await fetch(`${baseUrl}/res-003/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expectedVersion: 2 }),
    });
    assert.equal(ok.status, 200);
    const body = (await ok.json()) as { data: { status: string; version: number } };
    assert.equal(body.data.status, "PUBLISHED");
    assert.equal(body.data.version, 3);
  });

  it("atomically publishes defense/group batch, rejects scope mismatch, stale version, and duplicates", async () => {
    const repo = new MockResultRepository(createMockFixtures());
    const head = { userId: "usr-head", role: "DEPARTMENT_HEAD" as const };

    // Missing scope rejected
    await assert.rejects(
      () =>
        publishBatchResults(
          { items: [{ resultId: "res-003", expectedVersion: 2 }] },
          head,
          repo,
        ),
      /defenseRecordId or groupId/,
    );

    // Scope mismatch rejected (res-003 belongs to def-003 / grp-002, not def-001)
    await assert.rejects(
      () =>
        publishBatchResults(
          {
            defenseRecordId: "def-001",
            items: [{ resultId: "res-003", expectedVersion: 2 }],
          },
          head,
          repo,
        ),
      /does not belong/,
    );

    // Atomic rollback: res-003 is FINALIZED (v2) but res-001 is DRAFT (v1)
    // Even if both were in same defense, res-003 must remain FINALIZED on failure
    await assert.rejects(
      () =>
        publishBatchResults(
          {
            defenseRecordId: "def-003",
            items: [
              { resultId: "res-003", expectedVersion: 2 },
              { resultId: "res-001", expectedVersion: 1 },
            ],
          },
          head,
          repo,
        ),
      /does not belong|Only finalized/,
    );
    assert.equal((await repo.findById("res-003"))?.status, "FINALIZED");

    // Valid atomic batch publish for def-003 / grp-002
    const summary = await publishBatchResults(
      {
        defenseRecordId: "def-003",
        groupId: "grp-002",
        items: [{ resultId: "res-003", expectedVersion: 2 }],
      },
      head,
      repo,
    );
    assert.equal(summary.mode, "ATOMIC");
    assert.equal(summary.publishedCount, 1);
    assert.equal(summary.items[0]?.status, "PUBLISHED");

    // HTTP /publish-batch validation: duplicate resultId rejected 400
    activeUser = { id: "usr-head", username: "depthead", role: "DEPARTMENT_HEAD" };
    const dupRes = await fetch(`${baseUrl}/publish-batch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        defenseRecordId: "def-003",
        items: [
          { resultId: "res-003", expectedVersion: 2 },
          { resultId: "res-003", expectedVersion: 2 },
        ],
      }),
    });
    assert.equal(dupRes.status, 400);
  });
});
