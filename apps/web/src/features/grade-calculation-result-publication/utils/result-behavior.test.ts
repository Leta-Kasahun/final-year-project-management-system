import assert from "node:assert/strict";
import { test } from "node:test";
import { USER_ROLES } from "@/constants/roles";
import { ApiClientError } from "@/lib/apiClient";
import { resultKeys } from "../constants/result-query-keys";
import { individualMarkSchema } from "../schemas/result.schema";
import {
  formatMark,
  formatProjectTitle,
  formatUniversityStudentId,
  RESULT_HISTORY_ACTION_LABELS,
  RESULT_STATUS_LABELS,
} from "./result-display";
import { describeResultError, isMissingResultRoute, requiresResultReview, RESULT_CHANGED } from "./result-errors";
import { canEditDraft, canIngestResults } from "./result-permissions";

test("individual mark input accepts zero, maximum and decimals without rounding", () => {
  for (const [input, value] of [["0", 0], ["20", 20], [" 17.125 ", 17.125], ["1e-7", 0.0000001]] as const) {
    assert.equal(individualMarkSchema.parse(input), value);
  }
  for (const input of ["", " ", "-1", "20.1", "abc", "Infinity", "1e999", "0x10"]) {
    assert.equal(individualMarkSchema.safeParse(input).success, false, input);
  }
});

test("grade text distinguishes missing and zero marks, nullable student IDs, project titles, and history actions", () => {
  assert.equal(formatMark(null, 20), "—");
  assert.equal(formatMark(0, 20), "0/20");
  assert.equal(formatUniversityStudentId(null), "No university ID");
  assert.equal(formatUniversityStudentId("   "), "No university ID");
  assert.equal(formatUniversityStudentId("UGR/1001/16"), "UGR/1001/16");
  assert.equal(
    formatProjectTitle({ projectTitle: "Smart Energy Monitor", approvedTitleId: "t1" }),
    "Smart Energy Monitor",
  );
  assert.equal(
    formatProjectTitle({ projectTitle: null, approvedTitleId: "t1" }),
    "Title t1",
  );
  assert.equal(
    formatProjectTitle({ projectTitle: null, approvedTitleId: null }),
    "Untitled project",
  );
  assert.deepEqual(Object.values(RESULT_STATUS_LABELS), ["Draft", "Finalized", "Published"]);
  assert.equal(RESULT_HISTORY_ACTION_LABELS.CREATED, "Result created");
  assert.equal(RESULT_HISTORY_ACTION_LABELS.DRAFT_UPDATED, "Individual mark updated");
  assert.equal(RESULT_HISTORY_ACTION_LABELS.FINALIZED, "Result finalized");
});

test("editing and ingestion controls are strictly role-gated", () => {
  for (const role of Object.values(USER_ROLES)) {
    assert.equal(canEditDraft(role, { status: "DRAFT" }), role === USER_ROLES.EXAMINER_COMMITTEE);
    assert.equal(canEditDraft(role, { status: "FINALIZED" }), false);
    assert.equal(canEditDraft(role, { status: "PUBLISHED" }), false);
    assert.equal(
      canIngestResults(role),
      role === USER_ROLES.EXAMINER_COMMITTEE || role === USER_ROLES.DEPARTMENT_HEAD,
    );
  }
});

test("list, detail, history, and student caches are scoped to the authenticated identity and role", () => {
  const page = { page: 1, limit: 10 };
  const examiner = { id: "examiner", role: USER_ROLES.EXAMINER_COMMITTEE };
  const otherExaminer = { id: "head", role: USER_ROLES.EXAMINER_COMMITTEE };
  const head = { id: "head", role: USER_ROLES.DEPARTMENT_HEAD };
  const studentA = { id: "std-1", role: USER_ROLES.STUDENT };
  const studentB = { id: "std-2", role: USER_ROLES.STUDENT };
  assert.notDeepEqual(resultKeys.list(examiner, page), resultKeys.list(otherExaminer, page));
  assert.notDeepEqual(resultKeys.list(head, page), resultKeys.list(otherExaminer, page));
  assert.notDeepEqual(resultKeys.studentList(studentA, page), resultKeys.studentList(studentB, page));
  assert.notDeepEqual(resultKeys.detail(examiner, "result"), resultKeys.detail(head, "result"));
  assert.notDeepEqual(resultKeys.historyPage(examiner, "result", page), resultKeys.historyPage(head, "result", page));
});

test("route and record failures have different messages and uncertain writes require review", () => {
  const routeMissing = new ApiClientError(404, "Route GET /api/v1/results?page=1 not found", "NOT_FOUND");
  const recordMissing = new ApiClientError(404, "Result record not found", "NOT_FOUND");
  assert.equal(isMissingResultRoute(routeMissing), true);
  assert.equal(isMissingResultRoute(recordMissing), false);
  assert.equal(describeResultError(recordMissing, ""), "The requested result could not be found.");
  const conflict = new ApiClientError(409, "Result version conflict", "CONFLICT");
  assert.equal(describeResultError(conflict, ""), RESULT_CHANGED);
  for (const code of [0, 408, 409, 500, 503]) {
    assert.equal(requiresResultReview(new ApiClientError(code, "Failure")), true);
  }
  assert.equal(requiresResultReview(new ApiClientError(400, "Invalid input")), false);
});
