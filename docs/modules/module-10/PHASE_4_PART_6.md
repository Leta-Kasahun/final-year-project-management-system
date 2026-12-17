# Module 10 — Phase 4.6: Integration Audit and Release Readiness

**Document ID:** `M10-P4-006`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Branch:** `feature/grade-calculation-result-publication`  
**Audit Status:** Audited & Corrected (`UD-M10-07` & M11 Remain Formal Release Blockers for Automated End-to-End Publication)

---

## 1. End-to-End Workflow Audit Findings

| Stage | Status | Verified Implementation & Boundaries |
| --- | --- | --- |
| 1. M08 Examiner Grade Submission | **Verified (Unchanged)** | M08 submits `Grade` (`GradeStatus.SUBMITTED`) with `GradeComponent` scores (`30/30/20/20`) and `COMPLETED` `DefenseRecord`. M02 and M08 code/migrations were untouched. |
| 2. M10 Draft Ingestion | **Verified** | `POST /api/v1/results/ingest` delegates to `ingestEligibleDefenseResults`, authenticated + gated to `UserRole.EXAMINER_COMMITTEE` (`DefenseRecord.examinerId === req.user.id` fail-closed). |
| 3. Defense & Grade Eligibility | **Verified** | Enforces `DefenseRecord.status === COMPLETED`, `Grade.status === SUBMITTED`, `gradeVersion >= 1`, valid 4 components via `calculateFinalGrade` (zero silent `0` substitution), active `STUDENT` user, and parent cycle/group consistency. |
| 4. Per-Student Draft Persistence | **Verified** | Creates one `FinalResult` per eligible `Grade.id` (`gradeId @unique`) inside `prisma.$transaction` alongside `ResultHistory(CREATED)` and `AuditLog(RESULT_DRAFT_CREATED)`. |
| 5. Individual Mark Edit | **Verified** | `PATCH /api/v1/results/:resultId/individual-mark` enforces `EXAMINER_COMMITTEE` + `DefenseRecord.examinerId === req.user.id`, `DRAFT` status, `0..20` validation, `FOR UPDATE` row lock, `expectedVersion` check, `ResultHistory(DRAFT_UPDATED)`, and `AuditLog`. |
| 6. Result Finalization | **Verified** | `POST /api/v1/results/:resultId/finalize` validates readiness and re-verifies inside `finalizeResultAtomically` (`FOR UPDATE`, `COMPLETED` defense, `SUBMITTED` grade, matching `sourceGradeVersion`), recalculates `totalMark` server-side, sets `FINALIZED`, and writes `ResultHistory(FINALIZED)` + `AuditLog(RESULT_FINALIZED)`. |
| 7. Result Publication | **Blocked Pending `UD-M10-07`** | `POST /api/v1/results/:resultId/publish` remains unmounted (`404`); finalized results remain `FINALIZED` until publisher role/approval authority is confirmed. |
| 8. Student Published Result Access | **Verified** | `GET /api/v1/results/me` authenticates `STUDENT`, resolves M02 `Student` by `userId = req.user.id`, enforces `status = PUBLISHED` in PostgreSQL `WHERE`, paginates at DB level, and strips internal/examiner/FK fields. |

---

## 2. Security and Privacy Audit Findings

- **Role & Ownership Enforcement:**
  - `GET /api/v1/results/me` requires `authenticate`, `requireFirstLoginComplete`, and `authorize(UserRole.STUDENT)` (`403` for `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE`, `SUPER_ADMIN`, `ADVISOR`, `PROPOSAL_COMMITTEE`).
  - `PrismaResultRepository.listPublishedResultsForStudent` resolves the M02 `Student` row via `where: { userId: req.user.id }` and filters `FinalResult` strictly on `{ studentProfileId: studentProfile.id, studentUserId: studentProfile.userId, status: ResultStatus.PUBLISHED }`.
  - Strict Zod query validation (`studentResultsQuerySchema.strict()`) rejects IDOR attempts such as `?studentId=...`, `?userId=...`, or `?status=DRAFT` with `400 VALIDATION_ERROR`.
  - Student access to `GET /api/v1/results`, `GET /api/v1/results/:resultId`, `GET /api/v1/results/:resultId/history`, `/ingest`, `/individual-mark`, and `/finalize` returns `403 FORBIDDEN`.
- **Ingestion & Mutation Security:**
  - `POST /api/v1/results/ingest` rejects client-supplied `examinerId` or mark payloads (`400`, `.strict()`), uses `req.user.id` against `DefenseRecord.examinerId` (fail-closed without `Grade.examinerId` fallback), and denies targeted unassigned defenses (`403`).
  - Existing `DRAFT` (even edited) and `FINALIZED`/`PUBLISHED` results are never overwritten or version-bumped on repeated ingestion; concurrent `P2002` conflicts resolve safely per student.

---

## 3. M02 / M08 Contract Verification

- Verified `PrismaResultRepository` and `prisma-result.mapper.ts` directly against `apps/api/prisma/schema.prisma`:
  - `Grade` → `FinalResult.gradeId @unique` (1:1 per student evaluation within `1:N` `DefenseRecord` → `Grade`).
  - `Student` (`id`, `userId`) + `User` (`id`, `studentId` nullable, `role`, `isActive`) cleanly separated from `studentProfileId` / `studentUserId` / `universityStudentId`.
  - `GradeComponent` maxima (`30 / 30 / 20 / 20 = 100`) match Appendix A and `FR-M10-01..05`.
  - `AcademicCycle` (`id`, `name`, `startDate`, `endDate`) carries no invalid `isActive` assumption.

---

## 4. Database Integrity and Concurrency Findings

- **Prisma Uniqueness Constraints (`FinalResult`):**
  - `gradeId @unique` — prevents duplicate results per upstream M08 `Grade`.
  - `@@unique([defenseRecordId, studentProfileId])` — prevents duplicate results per student per defense.
  - `@@unique([studentProfileId, academicCycleId])` — prevents duplicate results per student per academic cycle.
- **Referential Integrity:** Foreign keys to `Grade`, `DefenseRecord`, `AcademicCycle`, `ProjectGroup`, `Student`, `User`, and `ResultHistory.result` preserve `Restrict` / `Cascade` boundaries. No schema change or migration was needed.
- **Transaction & Concurrency Safety:** `updateDraftIndividualMark` and `finalizeResultAtomically` use `SELECT ... FOR UPDATE` row locks + conditional `version`/`status` `updateMany` + atomic `ResultHistory` & `AuditLog` writes inside `prisma.$transaction`. Concurrent `POST /api/v1/results/ingest` calls safely recover from same-grade `P2002` conflicts while isolating unrelated student failures.

---

## 5. Frontend Integration Findings

- **Examiner Ingestion UI (`ResultIngestionPanel` / `useIngestResults`):**
  - Mounted strictly when `canIngestResults(actor.role)` (`EXAMINER_COMMITTEE` only; omitted for `DEPARTMENT_HEAD`).
  - Duplicate submissions blocked via `LoadingButton` `isLoading`/`disabled={isPending}`.
  - Displays loading, error (`ErrorAlert`), full/partial success summaries (`scanned`, `eligible`, `created`, `alreadyExists`, `skipped`, `failed`), and per-item rows; invalidates `resultKeys.lists(actor)` on completion.
- **Student Results UI (`StudentResultsAccess` / `StudentResultsWorkspace`):**
  - Protected by client auth/role/first-login gate (`StudentResultsAccess`) backed by strict server `GET /api/v1/results/me` RBAC.
  - Displays server-provided `totalMark` directly via `GradeBreakdown` without browser recalculation, includes explicit notice distinguishing published vs. unavailable results, and handles loading, error (+ retry), empty, and pagination states.
  - Role navigation (`navigation.ts`) limits `My Results` strictly to `STUDENT`.

---

## 6. Defects Discovered and Corrections Made

1. **Excess Internal FK Database UUIDs in `StudentPublishedResultRecord`:**
   - **Defect:** `GET /api/v1/results/me` previously included internal database foreign-key UUIDs (`academicCycleId`, `groupId`, `approvedTitleId`, `studentProfileId`, `studentUserId`) alongside human-readable labels.
   - **Fix:** Narrowed `StudentPublishedResultRecord` across backend/frontend types, mappers (`studentPublishedResultInclude`, `toStudentPublishedResultRecord`, `MockResultRepository`), and `StudentResultsWorkspace`, retaining only `id`, display metadata, marks, `status`, and `publishedAt`, and asserted exclusion of all 11 internal/audit/FK fields in both unit and PostgreSQL integration tests.
2. **Partial Ingestion Status Message When Records Are Skipped:**
   - **Defect:** `ResultIngestionView` reported `"Draft results ingested successfully."` when `created > 0` and `skipped > 0` with `failed === 0`, omitting the partial skip condition.
   - **Fix:** Added explicit branch for `summary.created > 0 && summary.skipped > 0` (`"Ingestion partially completed: some records created and some skipped."`).

---

## 7. Verification and Test Results

- **Backend Unit & API Regression (`npm exec --workspace=apps/api -- tsx --test ...`, 7 files, 8 suites):** **64 passed, 0 failed** (`exit 0`).
- **PostgreSQL Integration Tests (`npm exec --workspace=apps/api -- vitest run ...` across 3 files on `fypms_db`):** **11 passed, 0 failed** (`exit 0`):
  - `prisma-result.integration.test.ts`: **5 passed, 0 failed**
  - `prisma-ingestion.integration.test.ts`: **4 passed, 0 failed**
  - `prisma-student-access.integration.test.ts`: **2 passed, 0 failed** *(verifies student `/me` M02 `Student` relation lookup, `PUBLISHED` filtering, DB pagination counts, exclusion of all 11 internal fields, `400` on `?studentId=...`, `403` on non-student roles and examiner routes, and `404` on withheld `/publish`)*.
- **Frontend Regression & UI Tests (`npm exec --workspace=apps/web -- tsx --test ...`, 3 files):** **13 passed, 0 failed** (`exit 0`).
- **Lint, Typecheck & Production Builds (all `exit 0`):**
  - `npm run lint --workspace=apps/api` — **Passed**
  - `npm run typecheck --workspace=apps/api` — **Passed**
  - `npm run build --workspace=apps/api` — **Passed**
  - `npm run lint --workspace=apps/web` — **Passed**
  - `npm exec --workspace=apps/web -- tsc --noEmit` — **Passed**
  - `npm run build --workspace=apps/web` — **Passed** (`36/36` static pages including `/dashboard/student/results`)
  - `git diff --check` — **Passed** (`exit 0`)

---

## 8. Remaining Unresolved Policy Decisions

- **`UD-M10-07` (Blocking Publication Release):** Authorized role(s) and approval rules for `FINALIZED → PUBLISHED` remain unconfirmed.
- **Module 11 Notification Contract (Blocking Publication Notifications):** No M11 module or contract exists in `apps/api/src/modules/`.
- **Other Open Module 10 Decisions:** `UD-M10-06` (Department Head vs. Examiner finalization), `UD-M10-13` (current/default `AcademicCycle` ordering without `isActive`), `UD-M10-15` (`DefenseRecord.examinerId` vs. `Grade.examinerId` fallback), and `UD-M10-16` (`DEPARTMENT_HEAD` / automated ingestion triggers).

---

## 9. Release-Readiness Assessment

- **Ready for Controlled Pre-Publication Deployment / Review:** M08 → M10 ingestion (`POST /api/v1/results/ingest` + Examiner UI), validation, draft individual-mark editing, atomic finalization, audit/history logging, and Student `PUBLISHED` result viewing (`GET /api/v1/results/me` + `/dashboard/student/results`) pass all automated unit, integration, security, typecheck, lint, and build checks with strong concurrency, transaction, and privacy guarantees.
- **Not Yet Ready for Full End-to-End Automated Result Release:** Runtime transition from `FINALIZED` to `PUBLISHED` (`POST /api/v1/results/:resultId/publish`) and downstream M11 student notifications remain intentionally withheld until **`UD-M10-07`** and the **M11 notification contract** are formally approved and implemented.
