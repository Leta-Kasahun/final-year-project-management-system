import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import express from "express";
import { errorHandler, notFoundHandler } from "../../../middlewares/index.js";
import { createResultController } from "../controllers/result.controller.js";
import { MockResultRepository } from "../repository/mock-result.repository.js";
import { finalizeResultBodySchema, resultIdParamsSchema } from "../schemas/result-request.schema.js";
import { validate } from "../../../middlewares/validate.middleware.js";

describe("Module 10 API Security & Isolation (Part 3.3)", () => {
  let server: http.Server;
  let baseUrl: string;
  let activeUser: { id: string; username: string; role: string } | null = null;

  before(async () => {
    const repo = new MockResultRepository();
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

    const controller = createResultController(repo, { isMockMode: true });
    app.get("/api/v1/results", controller.listResults);
    app.get(
      "/api/v1/results/:resultId",
      validate({ params: resultIdParamsSchema }),
      controller.getResultById,
    );
    app.post(
      "/api/v1/results/:resultId/finalize",
      validate({ params: resultIdParamsSchema, body: finalizeResultBodySchema }),
      controller.finalizeResult,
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

  it("P3-API-16: rejects unauthenticated requests with 401", async () => {
    activeUser = null;
    const res = await fetch(baseUrl);
    assert.equal(res.status, 401);
  });

  it("P3-API-21..24: denies STUDENT and SUPER_ADMIN finalization with 403", async () => {
    activeUser = { id: "usr-std-001", username: "student1", role: "STUDENT" };
    const stdRes = await fetch(`${baseUrl}/res-001/finalize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expectedVersion: 1 }),
    });
    assert.equal(stdRes.status, 403);

    activeUser = { id: "usr-admin-1", username: "superadmin", role: "SUPER_ADMIN" };
    const adminRes = await fetch(`${baseUrl}/res-001/finalize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expectedVersion: 1 }),
    });
    assert.equal(adminRes.status, 403);
  });

  it("P3-API-26: denies unassigned examiner access with 403", async () => {
    activeUser = {
      id: "usr-exm-unknown",
      username: "unknown_examiner",
      role: "EXAMINER_COMMITTEE",
    };
    const res = await fetch(`${baseUrl}/res-001`);
    assert.equal(res.status, 403);
  });

  it("P3-API-51: rejects client-supplied total or extra fields in finalize body (400)", async () => {
    activeUser = {
      id: "usr-exm-1",
      username: "examiner1",
      role: "EXAMINER_COMMITTEE",
    };
    const res = await fetch(`${baseUrl}/res-001/finalize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expectedVersion: 1, totalMark: 100 }),
    });
    assert.equal(res.status, 400);
  });
});
