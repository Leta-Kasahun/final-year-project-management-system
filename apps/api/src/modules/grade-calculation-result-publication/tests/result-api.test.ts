import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import express from "express";
import { errorHandler, notFoundHandler } from "../../../middlewares/index.js";
import { createResultController } from "../controllers/result.controller.js";
import { MockResultRepository } from "../repository/mock-result.repository.js";
import {
  finalizeResultBodySchema,
  listResultsQuerySchema,
  resultHistoryQuerySchema,
  resultIdParamsSchema,
  updateIndividualMarkBodySchema,
} from "../schemas/result-request.schema.js";
import { validate } from "../../../middlewares/validate.middleware.js";

function createTestApp(repo: MockResultRepository, user: { id: string; username: string; role: string }) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.user = {
      id: user.id,
      username: user.username,
      role: user.role as never,
      firstLoginCompleted: true,
    };
    next();
  });

  const controller = createResultController(repo, { isMockMode: true });
  const router = express.Router();
  router.get("/", validate({ query: listResultsQuerySchema }), controller.listResults);
  router.get("/:resultId", validate({ params: resultIdParamsSchema }), controller.getResultById);
  router.post("/:resultId/validate", validate({ params: resultIdParamsSchema }), controller.validateResult);
  router.patch(
    "/:resultId/individual-mark",
    validate({ params: resultIdParamsSchema, body: updateIndividualMarkBodySchema }),
    controller.updateIndividualMark,
  );
  router.post(
    "/:resultId/finalize",
    validate({ params: resultIdParamsSchema, body: finalizeResultBodySchema }),
    controller.finalizeResult,
  );
  router.get(
    "/:resultId/history",
    validate({ params: resultIdParamsSchema, query: resultHistoryQuerySchema }),
    controller.getResultHistory,
  );

  app.use("/api/v1/results", router);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe("Module 10 REST API (Part 3.3)", () => {
  let server: http.Server;
  let baseUrl: string;
  let repo: MockResultRepository;

  before(async () => {
    repo = new MockResultRepository();
    const app = createTestApp(repo, {
      id: "usr-exm-1",
      username: "examiner1",
      role: "EXAMINER_COMMITTEE",
    });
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

  it("P3-API-01..12: lists, filters, searches, and paginates authorized results", async () => {
    const res = await fetch(`${baseUrl}?page=1&limit=10&status=DRAFT`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-module10-mode"), "mock");
    const body = (await res.json()) as {
      success: boolean;
      data: { items: Array<{ id: string }>; total: number };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.total, 2);

    const invalidPage = await fetch(`${baseUrl}?page=1.5`);
    assert.equal(invalidPage.status, 400);

    const excessiveLimit = await fetch(`${baseUrl}?limit=500`);
    assert.equal(excessiveLimit.status, 400);

    const invalidStatus = await fetch(`${baseUrl}?status=INVALID`);
    assert.equal(invalidStatus.status, 400);
  });

  it("P3-API-13..15: retrieves result details and rejects nonexistent/malformed IDs", async () => {
    const ok = await fetch(`${baseUrl}/res-001`);
    assert.equal(ok.status, 200);

    const notFound = await fetch(`${baseUrl}/res-999`);
    assert.equal(notFound.status, 404);

    const malformed = await fetch(`${baseUrl}/res$invalid`);
    assert.equal(malformed.status, 400);
  });

  it("P3-API-30..35: validates readiness without mutating state", async () => {
    const ready = await fetch(`${baseUrl}/res-001/validate`, { method: "POST" });
    assert.equal(ready.status, 200);
    const readyBody = (await ready.json()) as {
      data: { isReady: boolean; calculatedTotal: number | null };
    };
    assert.equal(readyBody.data.isReady, true);
    assert.equal(readyBody.data.calculatedTotal, 88);

    const incomplete = await fetch(`${baseUrl}/res-002/validate`, { method: "POST" });
    assert.equal(incomplete.status, 200);
    const incBody = (await incomplete.json()) as {
      data: { isReady: boolean; missingComponents: string[] };
    };
    assert.equal(incBody.data.isReady, false);
    assert.deepEqual(incBody.data.missingComponents, ["individual"]);
  });

  it("P3-API-36..48: updates draft individual mark and enforces version/bounds", async () => {
    const bad = await fetch(`${baseUrl}/res-002/individual-mark`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ individualMark: 25, expectedVersion: 1 }),
    });
    assert.equal(bad.status, 400);

    const ok = await fetch(`${baseUrl}/res-002/individual-mark`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ individualMark: 18, expectedVersion: 1 }),
    });
    assert.equal(ok.status, 200);
    const okBody = (await ok.json()) as { data: { version: number; individualMark: number } };
    assert.equal(okBody.data.individualMark, 18);
    assert.equal(okBody.data.version, 2);

    const stale = await fetch(`${baseUrl}/res-002/individual-mark`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ individualMark: 19, expectedVersion: 1 }),
    });
    assert.equal(stale.status, 409);
  });

  it("P3-API-49..67: finalizes result, prevents duplicates, and returns history", async () => {
    const fin = await fetch(`${baseUrl}/res-001/finalize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expectedVersion: 1 }),
    });
    assert.equal(fin.status, 200);
    const finBody = (await fin.json()) as {
      data: { status: string; totalMark: number; version: number };
    };
    assert.equal(finBody.data.status, "FINALIZED");
    assert.equal(finBody.data.totalMark, 88);
    assert.equal(finBody.data.version, 2);

    const dup = await fetch(`${baseUrl}/res-001/finalize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expectedVersion: 2 }),
    });
    assert.equal(dup.status, 409);

    const hist = await fetch(`${baseUrl}/res-001/history`);
    assert.equal(hist.status, 200);
    const histBody = (await hist.json()) as { data: { total: number } };
    assert.equal(histBody.data.total, 1);
  });
});
