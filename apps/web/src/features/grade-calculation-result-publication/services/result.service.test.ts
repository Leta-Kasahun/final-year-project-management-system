import assert from "node:assert/strict";
import { test } from "node:test";
import { AxiosHeaders } from "axios";
import { ApiClientError, apiClient } from "@/lib/apiClient";
import type { ResultPage, ResultRecord } from "../types/result.types";
import { resultService } from "./result.service";

const sampleMultiStudentPage: ResultPage<ResultRecord> = {
  items: [
    {
      id: "11111111-1111-1111-1111-111111111111",
      gradeId: "aaaa1111-1111-1111-1111-111111111111",
      defenseRecordId: "dddd1111-1111-1111-1111-111111111111",
      academicCycleId: "cccc1111-1111-1111-1111-111111111111",
      groupId: "99991111-1111-1111-1111-111111111111",
      approvedTitleId: "tttt1111-1111-1111-1111-111111111111",
      projectTitle: "Smart Result System",
      studentProfileId: "55551111-1111-1111-1111-111111111111",
      studentUserId: "uuuu1111-1111-1111-1111-111111111111",
      universityStudentId: "UGR/1001/16",
      studentName: "Dawit Mekonnen",
      sourceGradeVersion: 1,
      documentationMark: 25,
      implementationMark: 28,
      proposalMark: 17,
      individualMark: 18,
      totalMark: null,
      status: "DRAFT",
      version: 1,
      finalizedById: null,
      finalizedAt: null,
      publishedById: null,
      publishedAt: null,
      createdAt: "2026-06-01T09:00:00.000Z",
      updatedAt: "2026-06-01T09:00:00.000Z",
    },
    {
      id: "22222222-2222-2222-2222-222222222222",
      gradeId: "bbbb2222-2222-2222-2222-222222222222",
      defenseRecordId: "dddd1111-1111-1111-1111-111111111111",
      academicCycleId: "cccc1111-1111-1111-1111-111111111111",
      groupId: "99991111-1111-1111-1111-111111111111",
      approvedTitleId: "tttt1111-1111-1111-1111-111111111111",
      projectTitle: "Smart Result System",
      studentProfileId: "55552222-2222-2222-2222-222222222222",
      studentUserId: "uuuu2222-2222-2222-2222-222222222222",
      universityStudentId: null,
      studentName: "Meron Tadesse",
      sourceGradeVersion: 1,
      documentationMark: 25,
      implementationMark: 28,
      proposalMark: 17,
      individualMark: 19,
      totalMark: 89,
      status: "FINALIZED",
      version: 2,
      finalizedById: "examiner-1",
      finalizedAt: "2026-06-02T10:00:00.000Z",
      publishedById: null,
      publishedAt: null,
      createdAt: "2026-06-01T09:05:00.000Z",
      updatedAt: "2026-06-02T10:00:00.000Z",
    },
  ],
  total: 2,
  page: 1,
  limit: 10,
  totalPages: 1,
};

test("all result requests use the shared API prefix, supported params, write payloads, and map aligned DTOs", async () => {
  const originalAdapter = apiClient.defaults.adapter;
  const signal = new AbortController().signal;
  const id = "11111111-1111-1111-1111-111111111111";
  const filters = {
    page: 2,
    limit: 5,
    search: "Dawit",
    status: "DRAFT" as const,
    academicCycleId: "cccc1111-1111-1111-1111-111111111111",
    groupId: "99991111-1111-1111-1111-111111111111",
  };
  const history = { page: 1, limit: 10 };
  const mark = { individualMark: 0, expectedVersion: 1 };
  const finalize = { expectedVersion: 2 };

  const requests: unknown[] = [];
  apiClient.defaults.adapter = async (config) => {
    assert.equal(config.withCredentials, true);
    assert.ok(config.baseURL?.endsWith("/api/v1"));
    requests.push([
      config.method,
      config.url,
      config.params,
      config.data === undefined ? undefined : JSON.parse(config.data),
      config.signal,
    ]);
    const data =
      config.url === "/results"
        ? sampleMultiStudentPage
        : config.url === `/results/${id}`
          ? sampleMultiStudentPage.items[0]
          : null;
    return { config, status: 200, statusText: "OK", headers: {}, data: { success: true, data } };
  };

  try {
    const listed = await resultService.getResults(filters, signal);
    assert.equal(listed.items.length, 2);
    assert.equal(listed.items[0]?.defenseRecordId, listed.items[1]?.defenseRecordId);
    assert.notEqual(listed.items[0]?.gradeId, listed.items[1]?.gradeId);
    assert.equal(listed.items[1]?.universityStudentId, null);

    const detail = await resultService.getResultById(id, signal);
    assert.equal(detail.projectTitle, "Smart Result System");
    assert.equal(detail.universityStudentId, "UGR/1001/16");

    await resultService.validateResult(id);
    await resultService.updateIndividualMark(id, mark);
    await resultService.finalizeResult(id, finalize);
    await resultService.getResultHistory(id, history, signal);
  } finally {
    apiClient.defaults.adapter = originalAdapter;
  }

  assert.deepEqual(requests, [
    ["get", "/results", filters, undefined, signal],
    ["get", `/results/${id}`, undefined, undefined, signal],
    ["post", `/results/${id}/validate`, undefined, undefined, undefined],
    ["patch", `/results/${id}/individual-mark`, undefined, mark, undefined],
    ["post", `/results/${id}/finalize`, undefined, finalize, undefined],
    ["get", `/results/${id}/history`, history, undefined, signal],
  ]);
});

test("409 version conflict responses are surfaced as ApiClientError without silent retries", async () => {
  const originalAdapter = apiClient.defaults.adapter;
  let attempts = 0;

  apiClient.defaults.adapter = async (config) => {
    attempts += 1;
    return Promise.reject({
      isAxiosError: true,
      config,
      response: {
        status: 409,
        statusText: "Conflict",
        headers: new AxiosHeaders(),
        config,
        data: {
          success: false,
          code: "CONFLICT",
          message: "Result version conflict; please refresh",
        },
      },
    });
  };

  try {
    await assert.rejects(
      () =>
        resultService.finalizeResult("11111111-1111-1111-1111-111111111111", {
          expectedVersion: 1,
        }),
      (err: unknown) =>
        err instanceof ApiClientError &&
        err.statusCode === 409 &&
        err.code === "CONFLICT",
    );
    assert.equal(attempts, 1);
  } finally {
    apiClient.defaults.adapter = originalAdapter;
  }
});

test("ingestResults and getMyPublishedResults target aligned endpoints with expected payloads and pagination", async () => {
  const originalAdapter = apiClient.defaults.adapter;
  const signal = new AbortController().signal;
  const requests: unknown[] = [];

  const ingestionSummary = {
    scanned: 2,
    eligible: 1,
    created: 1,
    alreadyExists: 0,
    skipped: 1,
    failed: 0,
    items: [],
  };

  const studentPage = {
    items: [
      {
        id: "33333333-3333-3333-3333-333333333333",
        academicCycleName: "2026 Academic Cycle",
        academicCycleStartDate: "2026-09-01T00:00:00.000Z",
        academicCycleEndDate: "2027-07-01T00:00:00.000Z",
        groupName: "Group Alpha",
        projectTitle: "Smart Result System",
        universityStudentId: "UGR/1001/16",
        studentName: "Dawit Mekonnen",
        documentationMark: 26,
        implementationMark: 28,
        proposalMark: 18,
        individualMark: 19,
        totalMark: 91,
        status: "PUBLISHED",
        publishedAt: "2026-06-15T09:00:00.000Z",
      },
    ],
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  apiClient.defaults.adapter = async (config) => {
    requests.push([
      config.method,
      config.url,
      config.params,
      config.data === undefined ? undefined : JSON.parse(config.data),
      config.signal,
    ]);
    const data = config.url === "/results/ingest" ? ingestionSummary : studentPage;
    return { config, status: 200, statusText: "OK", headers: {}, data: { success: true, data } };
  };

  try {
    const ingestRes = await resultService.ingestResults({ defenseRecordId: "def-1" });
    assert.equal(ingestRes.created, 1);
    assert.equal(ingestRes.skipped, 1);

    const myRes = await resultService.getMyPublishedResults({ page: 1, limit: 10 }, signal);
    assert.equal(myRes.total, 1);
    assert.equal(myRes.items[0]?.status, "PUBLISHED");
    assert.equal(myRes.items[0]?.totalMark, 91);
  } finally {
    apiClient.defaults.adapter = originalAdapter;
  }

  assert.deepEqual(requests, [
    ["post", "/results/ingest", undefined, { defenseRecordId: "def-1" }, undefined],
    ["get", "/results/me", { page: 1, limit: 10 }, undefined, signal],
  ]);
});

test("getCycles, publishResult, and publishBatch target Phase 5.3/5.4 endpoints", async () => {
  const originalAdapter = apiClient.defaults.adapter;
  const requests: unknown[] = [];

  apiClient.defaults.adapter = async (config) => {
    requests.push([
      config.method,
      config.url,
      config.data === undefined ? undefined : JSON.parse(config.data),
    ]);
    if (config.url === "/results/cycles") {
      return {
        config,
        status: 200,
        statusText: "OK",
        headers: {},
        data: {
          success: true,
          data: {
            cycles: [{ id: "cyc-1", name: "2026 Cycle", startDate: "2026-01-01", endDate: "2026-12-31", isActive: true }],
            activeCycle: { id: "cyc-1", name: "2026 Cycle", startDate: "2026-01-01", endDate: "2026-12-31", isActive: true },
          },
        },
      };
    }
    if (config.url === "/results/res-1/publish") {
      return {
        config,
        status: 200,
        statusText: "OK",
        headers: {},
        data: {
          success: true,
          data: {
            id: "res-1",
            status: "PUBLISHED",
            version: 4,
          },
        },
      };
    }
    return {
      config,
      status: 200,
      statusText: "OK",
      headers: {},
      data: {
        success: true,
        data: {
          scope: { defenseRecordId: "def-1" },
          publishedCount: 1,
          items: [{ id: "res-1", status: "PUBLISHED", version: 4 }],
        },
      },
    };
  };

  try {
    const cycles = await resultService.getCycles();
    assert.equal(cycles.activeCycle?.id, "cyc-1");

    const single = await resultService.publishResult("res-1", { expectedVersion: 3 });
    assert.equal(single.status, "PUBLISHED");

    const batch = await resultService.publishBatch({
      defenseRecordId: "def-1",
      items: [{ resultId: "res-1", expectedVersion: 3 }],
    });
    assert.equal(batch.publishedCount, 1);
  } finally {
    apiClient.defaults.adapter = originalAdapter;
  }

  assert.deepEqual(requests, [
    ["get", "/results/cycles", undefined],
    ["post", "/results/res-1/publish", { expectedVersion: 3 }],
    ["post", "/results/publish-batch", { defenseRecordId: "def-1", items: [{ resultId: "res-1", expectedVersion: 3 }] }],
  ]);
});
