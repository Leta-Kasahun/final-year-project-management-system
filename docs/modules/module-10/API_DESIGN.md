# Module 10 — Grade Calculation & Result Publication: API Design

**Document ID:** `M10-API-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Base Path:** `/api/v1/results`  
**Status:** Phase 1 — Technical Design (Draft)

---

## 1. Conventions & Error Handling

All endpoints follow the existing `apps/api` conventions (`apps/api/src/middlewares/error.middleware.ts`, `auth.middleware.ts`, `rbac.middleware.ts`, `validate.middleware.ts`):
- **Authentication:** `authenticate` + `requireFirstLoginComplete` via HTTP-only JWT cookie (`accessToken`).
- **Success Envelope:** `{ "success": true, "data": ... }` (with `meta` for paginated lists).
- **Error Envelope:** `{ "success": false, "code": "VALIDATION_ERROR" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "INTERNAL_ERROR", "message": "...", "errors"?: [...] }`.

---

## 2. Proposed Backend Module Structure

```text
apps/api/src/modules/grade-calculation-result-publication/
├── controllers/
│   └── result.controller.ts
├── repository/
│   └── result.repository.ts
├── routes/
│   └── result.routes.ts
├── schemas/
│   └── result.schema.ts
├── services/
│   ├── grade-calculation.service.ts
│   └── result-lifecycle.service.ts
├── types/
│   └── result.types.ts
└── index.ts
```

---

## 3. Endpoint Specifications

| Method | Path | Purpose | Authorized Roles |
| --- | --- | --- | --- |
| `GET` | `/api/v1/results/eligible` | List M08 grading records eligible for finalization | `EXAMINER_COMMITTEE` (assigned), `DEPARTMENT_HEAD` |
| `POST` | `/api/v1/results/preview` | Validate components & preview calculated total (stateless) | `EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD` |
| `POST` | `/api/v1/results/:defenseRecordId/finalize` | Validate, calculate total, and finalize result (`DRAFT → FINALIZED`) | `TO CONFIRM` (`UD-M10-06`: `EXAMINER_COMMITTEE` / `DEPARTMENT_HEAD`) |
| `POST` | `/api/v1/results/:id/publish` | Publish a finalized result (`FINALIZED → PUBLISHED`) | `TO CONFIRM` (`UD-M10-07`: `DEPARTMENT_HEAD`) |
| `GET` | `/api/v1/results` | List authorized results (paginated, filterable) | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned), `ADVISOR` (advisees) |
| `GET` | `/api/v1/results/me` | Retrieve authenticated student's own `PUBLISHED` result | `STUDENT` |
| `GET` | `/api/v1/results/:id` | View single result details | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned), `ADVISOR` (advisee, published) |
| `GET` | `/api/v1/results/:id/history` | View grading & publication audit history | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned) |

---

### 3.1 `POST /api/v1/results/preview`
- **Purpose:** Stateless validation and server-side total calculation preview.
- **Request Body:**
  ```json
  {
    "documentationMark": 26,
    "implementationMark": 27,
    "proposalMark": 18,
    "individualMark": 17
  }
  ```
- **Validation Rules:** `documentationMark` (`0..30`), `implementationMark` (`0..30`), `proposalMark` (`0..20`), `individualMark` (`0..20`), finite numbers only.
- **200 OK:**
  ```json
  {
    "success": true,
    "data": {
      "documentationMark": 26,
      "implementationMark": 27,
      "proposalMark": 18,
      "individualMark": 17,
      "totalMark": 88,
      "isValid": true
    }
  }
  ```
- **400 Bad Request:** Returned when any component is missing, negative, exceeds max, or is non-numeric.

### 3.2 `POST /api/v1/results/:defenseRecordId/finalize`
- **Purpose:** Atomically validate all 4 components, compute `totalMark`, persist/update `FinalResult` with `status = FINALIZED`, and record `ResultHistory`.
- **Request Body:** `{ "expectedVersion": 1, "individualMark"?: 17 }` (optional `individualMark` only if `UD-M10-04` assigns entry to M10; any client-supplied `totalMark` is ignored).
- **Business Rules:** `BR-M10-01..13`, `BR-M10-16..18`, `BR-M10-20`.
- **200 OK:** Returns finalized `FinalResult` DTO.
- **Errors:** `400` (incomplete/invalid marks), `401`, `403` (not assigned/unauthorized), `404` (defense record not found), `409` (already finalized or version mismatch).

### 3.3 `POST /api/v1/results/:id/publish`
- **Purpose:** Transition `FINALIZED → PUBLISHED`, set `publishedById`/`publishedAt`, write `ResultHistory`, and emit M11 notification.
- **Note:** Publication authority remains `TO CONFIRM` (`UD-M10-07`).
- **Request Body:** `{ "expectedVersion": 2 }`.
- **200 OK:** Returns published `FinalResult` DTO.
- **Errors:** `401`, `403`, `404`, `409` (if `DRAFT` or already `PUBLISHED` or version mismatch).

### 3.4 `GET /api/v1/results/me`
- **Purpose:** Authenticated `STUDENT` retrieves their own `PUBLISHED` result(s).
- **Authorization:** `authorize(UserRole.STUDENT)` + `studentId === req.user.id` + `status === PUBLISHED`.
- **200 OK:** Returns student's published result(s) with component breakdown and `resultVersion`.
- **404 Not Found:** Returned if no `PUBLISHED` result exists for the student (never leaks `DRAFT` or `FINALIZED` marks).

### 3.5 `GET /api/v1/results/:id/history`
- **Purpose:** Returns chronological `ResultHistory` entries for auditability (`BR-M10-20`).
- **200 OK:** `{ "success": true, "data": [ { "id": "...", "resultVersion": 1, "action": "FINALIZED", "totalMark": 88, "actor": { ... }, "createdAt": "..." } ] }`.
