import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import express from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import { errorHandler, notFoundHandler, validate } from "../../../middlewares/index.js";
import { createResultController } from "../controllers/result.controller.js";
import { createMockFixtures } from "../mocks/result.fixtures.js";
import { MockResultRepository } from "../repository/mock-result.repository.js";
import {
  listResultsQuerySchema,
  publishResultBodySchema,
  resultIdParamsSchema,
  studentResultsQuerySchema,
} from "../schemas/result-request.schema.js";
import { RESULT_STATUS, type FinalResultRecord } from "../types/result.types.js";
import { getMyPublishedResults } from "./result-query.service.js";

function createStudentTestFixtures() {
  const base = createMockFixtures();
  const std1Published: FinalResultRecord = {
    ...base.results[2]!,
    id: "res-pub-1",
    gradeId: "grd-pub-1",
    defenseRecordId: "def-003",
    studentProfileId: "std-prof-001",
    studentUserId: "usr-std-001",
    universityStudentId: "STD-2026-001",
    studentName: "Dawit Mekonnen",
    documentationMark: 27,
    implementationMark: 28,
    proposalMark: 18,
    individualMark: 19,
    totalMark: 92,
    status: RESULT_STATUS.PUBLISHED,
    version: 3,
    publishedById: "dept-head-1",
    publishedAt: "2026-06-15T10:00:00.000Z",
  };
  const std1Draft = { ...base.results[0]! }; // usr-std-001 DRAFT
  const std1Finalized: FinalResultRecord = {
    ...base.results[2]!,
    id: "res-fin-std1",
    gradeId: "grd-fin-std1",
    studentProfileId: "std-prof-001",
    studentUserId: "usr-std-001",
    status: RESULT_STATUS.FINALIZED,
  };
  const std2Published: FinalResultRecord = {
    ...std1Published,
    id: "res-pub-2",
    gradeId: "grd-pub-2",
    studentProfileId: "std-prof-002",
    studentUserId: "usr-std-002",
    universityStudentId: "STD-2026-002",
    studentName: "Meron Tadesse",
  };

  base.results = [std1Draft, std1Finalized, std1Published, std2Published];
  return base;
}

describe("Module 10 Student Result Access Service & API (Phase 4.5)", () => {
  let server: http.Server;
  let baseUrl = "";
  let activeUser: { id: string; username: string; role: string } | null = null;

  before(async () => {
    const repo = new MockResultRepository(createStudentTestFixtures());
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
    app.get("/api/v1/results/me", validate({ query: studentResultsQuerySchema }), controller.getMyPublishedResults);
    app.get("/api/v1/results", validate({ query: listResultsQuerySchema }), controller.listResults);
    app.get("/api/v1/results/:resultId", validate({ params: resultIdParamsSchema }), controller.getResultById);
    app.post("/api/v1/results/:resultId/publish", validate({ params: resultIdParamsSchema, body: publishResultBodySchema }), controller.publishResult);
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

  it("returns only the authenticated student's PUBLISHED results without internal examiner fields", async () => {
    const repo = new MockResultRepository(createStudentTestFixtures());
    const page = await getMyPublishedResults(
      { userId: "usr-std-001", role: "STUDENT" },
      { page: 1, limit: 10 },
      repo,
    );

    assert.equal(page.total, 1);
    assert.equal(page.items.length, 1);
    const item = page.items[0]!;
    assert.equal(item.id, "res-pub-1");
    assert.equal(item.status, "PUBLISHED");
    assert.equal(item.totalMark, 92);
    for (const forbidden of [
      "sourceGradeVersion",
      "finalizedById",
      "publishedById",
      "version",
      "gradeId",
      "defenseRecordId",
      "studentProfileId",
      "studentUserId",
      "academicCycleId",
      "groupId",
      "approvedTitleId",
    ]) {
      assert.equal(forbidden in item, false, `Unexpected exposed field: ${forbidden}`);
    }
  });

  it("serves /me strictly to STUDENT, rejects IDOR query params, denies non-students, and leaves /publish disabled", async () => {
    activeUser = { id: "usr-std-001", username: "student1", role: "STUDENT" };
    const okRes = await fetch(`${baseUrl}/me?page=1&limit=10`);
    assert.equal(okRes.status, 200);
    const okBody = (await okRes.json()) as { data: { total: number; items: Array<{ id: string }> } };
    assert.equal(okBody.data.total, 1);
    assert.equal(okBody.data.items[0]?.id, "res-pub-1");

    const idorQuery = await fetch(`${baseUrl}/me?studentId=usr-std-002`);
    assert.equal(idorQuery.status, 400);

    for (const role of ["DEPARTMENT_HEAD", "EXAMINER_COMMITTEE", "SUPER_ADMIN", "ADVISOR"]) {
      activeUser = { id: `usr-${role}`, username: role.toLowerCase(), role };
      const denied = await fetch(`${baseUrl}/me`);
      assert.equal(denied.status, 403, `Expected 403 for ${role} on /me`);
    }

    // UD-M10-07: Only DEPARTMENT_HEAD may call /publish; missing expectedVersion returns 400
    for (const role of ["STUDENT", "EXAMINER_COMMITTEE", "SUPER_ADMIN", "ADVISOR"]) {
      activeUser = { id: `usr-${role}`, username: role.toLowerCase(), role };
      const deniedPub = await fetch(`${baseUrl}/res-fin-std1/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: 2 }),
      });
      assert.equal(deniedPub.status, 403, `Expected 403 for ${role} on /publish`);
    }

    activeUser = { id: "usr-head", username: "depthead", role: "DEPARTMENT_HEAD" };
    const missingVersion = await fetch(`${baseUrl}/res-fin-std1/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(missingVersion.status, 400);
  });
});
