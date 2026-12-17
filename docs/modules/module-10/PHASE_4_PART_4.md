# Module 10 — Phase 4.4: M08-to-M10 Draft Result Ingestion

**Document ID:** `M10-P4-004`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Branch:** `feature/grade-calculation-result-publication`  
**Status:** Phase 4.4 Complete (Idempotent M08 → M10 Ingestion Service, Route, Mock Support, PostgreSQL Integration Tests, and Docs Verified)

---

## 1. Architecture & Service Responsibilities

- **Dedicated Service:** [`result-ingestion.service.ts`](file:///home/hab/Documents/projects/final%20project/final-year-project-management-system/apps/api/src/modules/grade-calculation-result-publication/services/result-ingestion.service.ts) implements `ingestEligibleDefenseResults(input, actor, repo)`:
  1. Validates authenticated actor context (`assertActorContext`) and ingestion permission (`assertCanIngestResults`).
  2. When `defenseRecordId` is specified, checks existence (`repo.doesDefenseRecordExist`) and enforces fail-closed examiner assignment (`assertCanFinalizeOrEdit`).
  3. Always scopes upstream candidate queries using the authenticated `actor.userId` (`examinerId: actor.userId`), never trusting client-supplied examiner identifiers.
  4. Evaluates each scanned `UpstreamGradingRecord` independently via `evaluateUpstreamEligibility`.
  5. Skips ineligible records with explicit domain reasons without mutating state or substituting zeros.
  6. Creates missing `DRAFT` `FinalResult` records one per eligible submitted `Grade.id` via `repo.createDraftResult`, catching conflicts safely per student so a failure on one student never blocks or corrupts others.
  7. Returns `ResultIngestionSummary` (`scanned`, `eligible`, `created`, `alreadyExists`, `skipped`, `failed`, `items`).
- **Repository Reuse:** Reuses `IResultRepository`, `PrismaResultRepository`, `MockResultRepository`, `prisma-result.mapper.ts`, and existing `prisma.$transaction` atomic write conventions, adding only `doesDefenseRecordExist` and `listUpstreamGradingRecords` on `IResultRepository`. No second result table, M02/M08 mutation, or Prisma schema change was required.
- **Thin Controller:** `result.controller.ts` delegates HTTP handling for `ingestResults` strictly to `ingestEligibleDefenseResults`.

---

## 2. Endpoint & Authorization

- **Endpoint:** `POST /api/v1/results/ingest` (registered before `/:resultId` routes in `result.routes.ts`)
- **Middlewares:** `authenticate` → `requireFirstLoginComplete` → `authorize(UserRole.EXAMINER_COMMITTEE)` → `validate({ body: ingestResultsBodySchema })`
- **Request Body Schema (`ingestResultsBodySchema`, `.strict()`):** Optional `{ academicCycleId?, groupId?, defenseRecordId? }` (defaults to `{}` when omitted). Extra properties such as `examinerId` or mark values are rejected with `400 VALIDATION_ERROR`.
- **Examiner Assignment Policy:** Enforces fail-closed `DefenseRecord.examinerId === req.user.id` without `Grade.examinerId` fallback (`UD-M10-15`). Targeted `defenseRecordId` assigned to another examiner or `null` returns `403 FORBIDDEN`; unfiltered ingestion scans only defenses where `DefenseRecord.examinerId === req.user.id`.
- **Department Head Policy (`UD-M10-16`):** Existing Module 10 security rules (`SECURITY.md`, `result-authorization.ts`, `result.routes.ts`) grant `DEPARTMENT_HEAD` read/validation access only and do not authorize M10 result mutations. Without explicit policy confirmation, `DEPARTMENT_HEAD` (along with `STUDENT`, `SUPER_ADMIN`, `ADVISOR`, and `PROPOSAL_COMMITTEE`) receives `403 FORBIDDEN` on `POST /api/v1/results/ingest`.

---

## 3. Source-to-Result Mapping & Eligibility

Each eligible M08 `Grade` maps 1:1 into a `DRAFT` `FinalResult` (`FinalResult.gradeId @unique`) using server-side authoritative database records:

| Field | Authoritative M08/M02/M01 Source | Verification Applied |
| --- | --- | --- |
| `gradeId` | `Grade.id` | Non-empty & `FinalResult.gradeId @unique` |
| `defenseRecordId` | `Grade.defenseRecordId` / `DefenseRecord.id` | Matches target filter (if provided) and `DefenseRecord.status === COMPLETED` |
| `academicCycleId` | `Grade.academicCycleId` | Must equal `DefenseRecord.academicCycleId` |
| `groupId` | `Grade.groupId` | Must equal `DefenseRecord.groupId` |
| `studentProfileId` | `Grade.studentId` / `Student.id` | Must match `Student.id` |
| `studentUserId` | `Student.userId` / `User.id` | User must have `role === STUDENT` and `isActive === true` |
| `sourceGradeVersion` | `Grade.gradeVersion` | Integer `>= 1` and `Grade.status === SUBMITTED` |
| Component Marks | `GradeComponent` (`DOCUMENTATION`, `IMPLEMENTATION`, `PROPOSAL`, `INDIVIDUAL`) | All 4 non-null finite numbers validated by `calculateFinalGrade` (`0..30`, `0..30`, `0..20`, `0..20`) |
| Initial Draft State | M10 Draft | `status = DRAFT`, `totalMark = null`, `version = 1` |

---

## 4. Idempotency, Concurrency & Transaction Guarantees

1. **Authoritative Identity:** `Grade.id` (`FinalResult.gradeId @unique`) drives existence checks and database uniqueness, creating one `FinalResult` per eligible student `Grade` (supporting 3–5 students per `DefenseRecord`).
2. **Non-Overwrite Invariant:** Existing `DRAFT` (even after individual-mark edits and version increments), `FINALIZED`, or `PUBLISHED` rows are never overwritten and never have `version` mutated when ingestion runs again.
3. **Concurrent `P2002` Handling:** When concurrent requests pass `findByGradeId` simultaneously and one hits PostgreSQL `P2002` (`ConflictError`) inside `PrismaResultRepository.createDraftResult`, `ingestSingleGrade` re-queries `findByGradeId(upstream.gradeId)`:
   - If found (created by the racing request for the same `gradeId`), resolves safely to `ALREADY_EXISTS` without failing the batch.
   - If not found (e.g., `@@unique([studentProfileId, academicCycleId])` collision from another defense), reports `FAILED` cleanly for that student alone.
4. **Atomic Creation:** Each `createDraftResult` runs in its own `prisma.$transaction`, re-verifying M08/M02/M01 source identifiers on `tx.grade` and inserting `FinalResult`, `ResultHistory` (`CREATED`), and `AuditLog` (`RESULT_DRAFT_CREATED`) atomically.

---

## 5. Error & Skip Handling

- **Ineligible (`SKIPPED`):** Non-`COMPLETED` defenses (`SCHEDULED`, `IN_PROGRESS`, `CANCELLED`), `DRAFT` upstream grades, missing component rows, out-of-range marks, invalid `gradeVersion`, inactive/non-student accounts, and mismatched `Grade`/`DefenseRecord` identifiers are skipped with a clear domain reason and zero silent `0` substitution.
- **Partial Failure Isolation (`FAILED`):** Each candidate executes inside an isolated `try/catch` and separate database transaction; one student's persistence error or unique conflict does not roll back or corrupt preceding or succeeding students.
- **No Internal Leakage:** Unexpected persistence exceptions return generic failure messages without exposing Prisma queries or stack traces.

---

## 6. Verification & Test Results

- **Backend Module 10 Regression + Ingestion Unit/API Tests (`tsx --test`, 6 files, 7 suites):** **62 passed, 0 failed** (`result-ingestion.service.test.ts` + all 5 existing backend suites).
- **Live PostgreSQL Integration Tests (`vitest`, `fypms_db`):** **9 passed, 0 failed**:
  - `prisma-result.integration.test.ts`: **5 passed, 0 failed**
  - `prisma-ingestion.integration.test.ts`: **4 passed, 0 failed** (covering single & multi-student completed defenses, `sourceGradeVersion`, `ResultHistory` + `AuditLog`, concurrent HTTP ingestion `P2002` races, non-overwrite of edited `DRAFT` & `FINALIZED` records, `IN_PROGRESS` defense, `DRAFT` grade, missing component, invalid component score, mismatched `academicCycleId`, inactive student account, fail-closed `DefenseRecord.examinerId` vs `Grade.examinerId`, role denials, and partial `@@unique([studentProfileId, academicCycleId])` failure isolation).
- **Frontend Module 10 Regression Tests (`tsx --test`, 3 files):** **10 passed, 0 failed**.
- **Lint, Typecheck & Build:**
  - `npm run lint --workspace=apps/api`: **Passed**
  - `npm run typecheck --workspace=apps/api`: **Passed**
  - `npm run build --workspace=apps/api`: **Passed**
  - `npm run lint --workspace=apps/web`: **Passed**
  - `npm exec --workspace=apps/web -- tsc --noEmit`: **Passed**
  - `npm run build --workspace=apps/web`: **Passed** (`35/35` static pages)

---

## 7. Remaining Policy Decisions & Integration Gaps

- **`UD-M10-16` (Ingestion Trigger Authority):** Confirm whether `DEPARTMENT_HEAD` or M08 defense-completion event hooks should also trigger draft result ingestion automatically, and whether Examiner UI should expose a "Sync / Ingest Submitted Grades" action button.
- **`UD-M10-06`, `UD-M10-07`, `UD-M10-13`, `UD-M10-15`:** Department Head finalization/publication permissions, active/current `AcademicCycle` ordering, and `DefenseRecord.examinerId` vs `Grade.examinerId` fallback remain unresolved.
- **Remaining Phase 4.5+ Work:**
  - Frontend trigger / sync UX (if manual trigger is retained alongside or instead of M08 completion hook).
  - `POST /api/v1/results/:resultId/publish` (`FINALIZED → PUBLISHED`) + M11 publication notifications (`UD-M10-07`).
  - `GET /api/v1/results/me` + student result viewing UI (`PUBLISHED` only).
  - Real M02 academic cycle and group selector integration (`UD-M10-13`).
