# Module 10 — Grade Calculation & Result Publication: API Design

**Document ID:** `M10-API-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Base Path:** `/api/v1/results`  
**Status:** Phase 4.5 — Examiner Ingestion UI + Student `/me` Implemented (`/publish` Blocked on `UD-M10-07`)

---

## 1. Conventions & Error Handling

All endpoints follow the existing `apps/api` conventions (`apps/api/src/middlewares/error.middleware.ts`, `auth.middleware.ts`, `rbac.middleware.ts`, `validate.middleware.ts`):
- **Authentication:** `authenticate` + `requireFirstLoginComplete` via HTTP-only JWT cookie (`access_token`) or Bearer token.
- **Success Envelope:** `{ "success": true, "data": ... }` (paginated lists return `{ items, total, page, limit, totalPages }`).
- **Error Envelope:** `{ "success": false, "code": "VALIDATION_ERROR" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "INTERNAL_ERROR", "message": "...", "errors"?: [...] }`.

---

## 2. Backend Module Structure

```text
apps/api/src/modules/grade-calculation-result-publication/
├── constants/
├── controllers/
├── mocks/
├── repository/
├── routes/
├── schemas/
├── services/
├── tests/
├── types/
└── index.ts
```

---

## 3. Endpoint Specifications

### 3.1 Implemented Endpoints (PostgreSQL & Mock Modes)

| Method | Path | Purpose | Authorized Roles |
| --- | --- | --- | --- |
| `GET` | `/api/v1/results` | List authorized per-student results (paginated, filterable) | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned) |
| `GET` | `/api/v1/results/me` | Retrieve authenticated student's own `PUBLISHED` result(s) via M02 `Student` profile | `STUDENT` (`studentUserId === req.user.id`, `status = PUBLISHED`) |
| `POST` | `/api/v1/results/ingest` | Idempotently create `DRAFT` results from eligible submitted M08 grades | `EXAMINER_COMMITTEE` (assigned; `UD-M10-16` open for `DEPARTMENT_HEAD`) |
| `GET` | `/api/v1/results/:resultId` | View single per-student result details | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned) |
| `POST` | `/api/v1/results/:resultId/validate` | Check finalization readiness without mutating state | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned) |
| `PATCH` | `/api/v1/results/:resultId/individual-mark` | Update `DRAFT` individual mark (`0..20`) with `expectedVersion` | `EXAMINER_COMMITTEE` (assigned) |
| `POST` | `/api/v1/results/:resultId/finalize` | Validate M08 state, calculate total, finalize (`DRAFT → FINALIZED`) | `EXAMINER_COMMITTEE` (assigned; subject to `UD-M10-06`) |
| `GET` | `/api/v1/results/:resultId/history` | View paginated result audit history | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned) |

> **Identity Note:** `:resultId` identifies a single student's `FinalResult` (1:1 with M08 `Grade.id` via `gradeId`), **not** a group `DefenseRecord.id` (`defenseRecordId`), because one `DefenseRecord` has 3–5 student `Grade` rows.

### 3.2 Blocked Endpoints Pending Departmental Decision

| Method | Path | Purpose | Blocker |
| --- | --- | --- | --- |
| `POST` | `/api/v1/results/:resultId/publish` | Publish a finalized result (`FINALIZED → PUBLISHED`) | Blocked until `UD-M10-07` confirms authorized publisher role(s) and approval rules |

---

### 3.3 `FinalResultRecord` DTO Fields (Contract-Aligned)

```json
{
  "id": "res-001",
  "gradeId": "grd-001",
  "defenseRecordId": "def-001",
  "academicCycleId": "cyc-2026",
  "groupId": "grp-001",
  "approvedTitleId": "title-001",
  "projectTitle": "Smart Campus Energy Monitor",
  "studentProfileId": "std-prof-001",
  "studentUserId": "usr-std-001",
  "universityStudentId": "STD-2026-001",
  "studentName": "Dawit Mekonnen",
  "sourceGradeVersion": 1,
  "documentationMark": 25,
  "implementationMark": 28,
  "proposalMark": 17,
  "individualMark": 18,
  "totalMark": null,
  "status": "DRAFT",
  "version": 1,
  "finalizedById": null,
  "finalizedAt": null,
  "publishedById": null,
  "publishedAt": null,
  "createdAt": "2026-06-01T09:00:00.000Z",
  "updatedAt": "2026-06-01T09:00:00.000Z"
}
```

### 3.4 `POST /api/v1/results/:resultId/validate` & `POST /api/v1/results/:resultId/finalize`
- **Request Body (`finalize`):** `{ "expectedVersion": 1 }` (strict schema; caller-supplied totals or extra fields return `400`).
- **Preconditions Verified Against Upstream (`gradeId`):**
  1. Result exists and is in `DRAFT` status (`409` if already `FINALIZED` or `PUBLISHED`).
  2. Upstream M08 `Grade` found by `gradeId`, matching both `gradeId` and `defenseRecordId`.
  3. `defenseStatus === "COMPLETED"` (`400 VALIDATION_ERROR` otherwise).
  4. `sourceGradingStatus === "SUBMITTED"` (`400 VALIDATION_ERROR` if still `DRAFT`).
  5. `upstream.gradeVersion === result.sourceGradeVersion` (`409 CONFLICT` if stale).
  6. All four components (`0..30`, `0..30`, `0..20`, `0..20`) present and valid.
- **200 OK (`finalize`):** Computes authoritative `totalMark` server-side, increments `version`, transitions `DRAFT → FINALIZED`, and appends `FINALIZED` snapshot to `ResultHistory`.

### 3.5 `GET /api/v1/results/:resultId/history`
- **Query Params:** `page` (default `1`), `limit` (default `20`, max `100`).
- **200 OK:** `{ "success": true, "data": { "items": [...], "total": 1, "page": 1, "limit": 20, "totalPages": 1 } }`.

### 3.6 `POST /api/v1/results/ingest`
- **Request Body (strict optional):** `{ "academicCycleId"?: string, "groupId"?: string, "defenseRecordId"?: string }`. Unknown fields (e.g., `examinerId`, mark overrides) fail with `400 VALIDATION_ERROR`.
- **Scope & Authorization:** Uses `req.user.id` exclusively against `DefenseRecord.examinerId`. Passing a `defenseRecordId` not assigned to the caller fails with `403 FORBIDDEN` (`404` if nonexistent). Unfiltered calls scan only defenses assigned to the authenticated examiner.
- **200 OK:** Returns `{ scanned, eligible, created, alreadyExists, skipped, failed, items }`. Existing `DRAFT` or `FINALIZED` rows are never overwritten.

### 3.7 `GET /api/v1/results/me`
- **Authorization:** Authenticated `STUDENT` only (`403` for all non-student roles).
- **Query Params (strict):** `page` (default `1`, max `1000`), `limit` (default `10`, max `100`). Unknown query parameters (e.g., `studentId`, `userId`, `status`) fail with `400 VALIDATION_ERROR`.
- **Persistence & Security:** Resolves M02 `Student` by `userId = req.user.id` and filters PostgreSQL `FinalResult` by `{ studentProfileId, studentUserId, status: PUBLISHED }`. Strips internal examiner/audit and FK UUID fields (`sourceGradeVersion`, `finalizedById`, `finalizedAt`, `publishedById`, `version`, `gradeId`, `defenseRecordId`, `studentProfileId`, `studentUserId`, `academicCycleId`, `groupId`, `approvedTitleId`, `ResultHistory`).
