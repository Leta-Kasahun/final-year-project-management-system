# Module 10 — Phase 5.1: Departmental Acceptance Package

**Document ID:** `M10-P5-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Module Owner:** Habtamu Befekadu  
**Branch:** `feature/grade-calculation-result-publication`  
**Status:** Prepared for Departmental Review (Automated Pre-Publication Checks Verified; Publication Blocked Pending `UD-M10-07` & Departmental Acceptance `PENDING`)

---

## 1. Module Overview and Objectives

Module 10 (`grade-calculation-result-publication`) validates defense grading components received from Module 8, computes authoritative final marks out of `100`, manages individual-mark adjustments where provisionally permitted on `DRAFT` records, atomically finalizes eligible results with optimistic concurrency and audit history, and serves officially `PUBLISHED` results exclusively to the authenticated owning student.

Primary objectives:
- Enforce the approved rubric (`Documentation 30 + Implementation 30 + Proposal 20 + Individual 20 = 100`) server-side without accepting caller-computed totals.
- Maintain strict per-student `FinalResult` traceability (`1:1` with M08 `Grade.id`, multi-student per `DefenseRecord`).
- Guarantee ACID transactions, row-level concurrency safety (`SELECT ... FOR UPDATE` + `version`), and immutable `ResultHistory` + `AuditLog` trails.
- Withhold automated result publication (`POST /api/v1/results/:resultId/publish`) and downstream M11 notifications until departmental policy decisions and contracts are explicitly approved.

---

## 2. Scope and Responsibilities

- **In Scope (Implemented):**
  - Idempotent M08-to-M10 draft ingestion (`POST /api/v1/results/ingest`) with single-student granularity per defense `Grade`.
  - Pure server-side and client-preview grade validation and total calculation (`calculateFinalGrade`).
  - Finalization readiness validation (`POST /api/v1/results/:resultId/validate`).
  - Provisional `DRAFT` individual-mark update (`PATCH /api/v1/results/:resultId/individual-mark`).
  - Atomic finalization (`POST /api/v1/results/:resultId/finalize`) locking marks and recording `FINALIZED` snapshots.
  - Authorized result listing, filtering, detail view, and history retrieval (`GET /api/v1/results`, `/:resultId`, `/:resultId/history`).
  - Student self-service retrieval of `PUBLISHED` results (`GET /api/v1/results/me` + `/dashboard/student/results`).
- **Out of Scope / Held by Policy or Dependency:**
  - Result publication endpoint (`POST /api/v1/results/:resultId/publish`) — withheld pending `UD-M10-07`.
  - M11 notification delivery — pending M11 module/contract availability and stakeholder confirmation of notification rules (`FR-M10-17`; tracked as a Phase 5 governance item outside canonical `UD-M10-01..16`).
  - Appeal revisions from M09 — model enum/history scaffolding present (`APPEAL_REVISED`, `resultVersion`), M09 module unavailable (`UD-M10-10`).
  - No AI grading, GitHub auto-grading, letter-grade/GPA calculation (`UD-M10-12`), or automatic weekly-advisor mark blending (`UD-M10-03`).

---

## 3. Architecture and Module Dependencies

- **Backend Layers (`apps/api/src/modules/grade-calculation-result-publication/`):**
  - `routes/result.routes.ts` — Express 5 router mounted at `/api/v1/results` (`apps/api/src/app.ts`), wired with `authenticate`, `requireFirstLoginComplete`, `authorize(...)`, and Zod `validate(...)`.
  - `controllers/result.controller.ts` — HTTP envelope handlers and `Cache-Control: no-store`.
  - `services/` — `grade-calculation.service.ts`, `result-ingestion.service.ts`, `result-validation.service.ts`, `result-individual-mark.service.ts`, `result-finalization.service.ts`, `result-query.service.ts`, `result-authorization.ts`.
  - `repository/` — `IResultRepository`, `PrismaResultRepository` + `prisma-result.mapper.ts`, `MockResultRepository`, `createModule10Repository`.
- **Frontend Feature (`apps/web/src/features/grade-calculation-result-publication/`):**
  - Thin App Router pages: `/dashboard/examiner/results`, `/dashboard/department-head/results`, `/dashboard/student/results`.
  - Workspaces & components: `ResultManagementWorkspace`, `ResultIngestionPanel`, `ResultTable`, `ResultDetails`, `IndividualMarkDialog`, `FinalizeResultDialog`, `ResultHistory`, `StudentResultsAccess`, `StudentResultsWorkspace`.
- **Cross-Module Dependencies:**
  - **M01 (`identity-access-mngt`):** `User` (`id`, `role`, `studentId`, `isActive`, `firstName`, `lastName`), `AuditLog`, HTTP-only JWT cookie / Bearer auth, `requireFirstLoginComplete`.
  - **M02 (`academic-administration`):** `AcademicCycle`, `ProjectGroup`, `GroupMember`, `Student` (`id` profile UUID, `userId` FK).
  - **M03 (`project-title-managment-examination`):** Approved `ProjectTitle` via `DefenseRecord.approvedTitleId`.
  - **M08 (`final-defense-grading`):** `DefenseRecord`, `Grade`, `GradeComponent`.
  - **M09 / M11 / M12:** Not yet implemented in `apps/api/src/modules/`.

---

## 4. End-to-End Workflow

```text
M01 Login & Role Check
  -> M02 AcademicCycle + ProjectGroup + Student + GroupMember + Approved ProjectTitle
  -> M08 Examiner Grade Entry (PUT /grades) & Submission (POST /grades/submit, gradeVersion v1 -> v2)
  -> M08 Defense Completion (auto-COMPLETED on all-member submit, or explicit PATCH /defenses/:id)
  -> M10 Draft Ingestion (POST /api/v1/results/ingest -> creates 1 DRAFT FinalResult per submitted Grade)
  -> M10 Readiness Check (POST /api/v1/results/:resultId/validate)
  -> Optional DRAFT Individual Mark Edit (PATCH /api/v1/results/:resultId/individual-mark, 0..20)
  -> M10 Atomic Finalization (POST /api/v1/results/:resultId/finalize -> FINALIZED, computes totalMark server-side)
  -> [WITHHELD BY UD-M10-07] Result Publication (FINALIZED -> PUBLISHED) + [PENDING M11] Notification
  -> Student Published Access (GET /api/v1/results/me -> PUBLISHED rows only for authenticated Student)
```

---

## 5. API Endpoint Inventory

Base prefix: `/api/v1/results` (`apps/api/src/modules/grade-calculation-result-publication/routes/result.routes.ts`).

| Method | Endpoint | Allowed Roles | Purpose | Status |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/results` | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned) | Paginated/filterable result listing | **Implemented** |
| `GET` | `/api/v1/results/me` | `STUDENT` | Paginated own `PUBLISHED` results (IDOR-strict) | **Implemented** |
| `POST` | `/api/v1/results/ingest` | `EXAMINER_COMMITTEE` (assigned) | Idempotent draft ingestion from M08 | **Implemented** |
| `GET` | `/api/v1/results/:resultId` | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned) | Retrieve single per-student result | **Implemented** |
| `POST` | `/api/v1/results/:resultId/validate` | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned) | Non-mutating finalization readiness check | **Implemented** |
| `PATCH` | `/api/v1/results/:resultId/individual-mark` | `EXAMINER_COMMITTEE` (assigned) | Edit `DRAFT` individual mark (`0..20`) | **Implemented** |
| `POST` | `/api/v1/results/:resultId/finalize` | `EXAMINER_COMMITTEE` (assigned; pending `UD-M10-06`) | Atomic validation, total calc & `FINALIZED` lock | **Implemented** |
| `GET` | `/api/v1/results/:resultId/history` | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE` (assigned) | Chronological `ResultHistory` (paginated in memory by controller) | **Implemented** |
| `POST` | `/api/v1/results/:resultId/publish` | `TO CONFIRM` (`UD-M10-07`) | Atomic `FINALIZED -> PUBLISHED` transition | **Blocked (`404`)** |

---

## 6. Database Entities and Relationships

Defined in `apps/api/prisma/schema.prisma` (lines 823–900) and applied via migration `20261216170232_add_module10_grade_calculation_results`:

- **`FinalResult`:**
  - Identity & FKs: `id` (`UUID`), `gradeId` (`@unique`, `Grade`), `defenseRecordId` (`DefenseRecord`), `academicCycleId` (`AcademicCycle`), `groupId` (`ProjectGroup`), `studentProfileId` (`Student`), `studentUserId` (`User`), `sourceGradeVersion` (`Int`).
  - Marks: `documentationMark`, `implementationMark`, `proposalMark`, `individualMark`, `totalMark` (`Decimal(5,2)?`).
  - State & Concurrency: `status` (`ResultStatus`: `DRAFT | FINALIZED | PUBLISHED`), `version` (`Int`, default `1`), `resultVersion` (`Int`, default `1`), `finalizedById`/`finalizedAt`, `publishedById`/`publishedAt`.
  - Uniqueness & Indexes: `gradeId @unique`, `@@unique([defenseRecordId, studentProfileId])`, `@@unique([studentProfileId, academicCycleId])`, plus indexes on `defenseRecordId`, `(academicCycleId, status)`, `groupId`, `(studentUserId, status)`.
- **`ResultHistory`:**
  - `id` (`UUID`), `resultId` (`FinalResult` FK, `onDelete: Cascade`), `resultVersion`, `action` (`CREATED | DRAFT_UPDATED | FINALIZED | PUBLISHED | APPEAL_REVISED`), `previousState` (`Json?`), `newState` (`Json`), `version`, `actorId` (`User` FK, `onDelete: Restrict`), `reason`, `createdAt`.
  - Append-only semantic behavior enforced at repository/service layers; cascade only occurs on controlled DB test cleanup if parent `FinalResult` is removed.

---

## 7. Authorization and Security Controls

- **Middleware Gate:** Every `/api/v1/results/*` route runs `authenticate` (validates active user & JWT cookie/Bearer token) and `requireFirstLoginComplete` (`403` when `firstLoginCompleted === false`).
- **Role & Ownership Enforcement (`result-authorization.ts`):**
  - `SUPER_ADMIN` is explicitly denied grading, ingestion, individual-mark edit, and finalization (`403`).
  - `EXAMINER_COMMITTEE` access is scoped fail-closed to defenses where `DefenseRecord.examinerId === req.user.id` (`Grade.examinerId` fallback disabled pending `UD-M10-15`).
  - `DEPARTMENT_HEAD` has global read, validate, and history inspection (`GET` + `POST /validate`), with write/ingest disabled pending `UD-M10-06`/`UD-M10-16`.
  - `STUDENT` is restricted strictly to `GET /api/v1/results/me`, resolving `Student` via `userId = req.user.id`, querying `status = PUBLISHED` in PostgreSQL, stripping all internal FK/audit/examiner fields, and rejecting unknown/IDOR query keys (`?studentId`, `?status`) with `.strict()` `400 VALIDATION_ERROR`.
  - `ADVISOR` and `PROPOSAL_COMMITTEE` receive `403 FORBIDDEN` on all `/api/v1/results/*` endpoints (`result.routes.ts` / `result-authorization.ts`); any future advisor access to published advisee results remains an unapproved policy (`SECURITY.md`).
  - Production mock-mode safeguard: `createModule10Repository` throws if `NODE_ENV === "production" && MODULE10_MOCK_MODE === true`; `ResultManagementWorkspace` checks `isModule10MockEnabled`.

---

## 8. Grading Formula and Component Weights

- Authoritative service: `calculateFinalGrade` (`apps/api/src/modules/grade-calculation-result-publication/services/grade-calculation.service.ts`) backed by `GRADING_LIMITS`:
  - `documentation`: `0..30`
  - `implementation`: `0..30`
  - `proposal`: `0..20`
  - `individual`: `0..20`
  - `total`: `documentation + implementation + proposal + individual` (`0..100`, precision-safe summation `toFixed(6)`).
- Rejects missing/`null`/`undefined`/`NaN`/`Infinity`/non-numeric strings and negative or over-maximum marks (`400 VALIDATION_ERROR`). Zero (`0`) is explicitly valid across all components and total. Caller-supplied `totalMark` is stripped/ignored on the server.

---

## 9. M08-to-M10 Integration Behavior

- Triggered via `POST /api/v1/results/ingest` (optional `defenseRecordId`, `.strict()` rejects caller `examinerId`).
- Eligibility rules (`evaluateUpstreamEligibility` in `result-ingestion.service.ts`):
  1. Non-empty upstream IDs matching parent defense `academicCycleId` and `groupId`.
  2. Student `User.isActive !== false` and `User.role === "STUDENT"`.
  3. `DefenseRecord.status === "COMPLETED"`.
  4. `Grade.status === "SUBMITTED"` with integer `gradeVersion >= 1`.
  5. All 4 components present, finite, and within `30/30/20/20` (no silent `0` substitution).
- Idempotency & concurrency: Existing `DRAFT`, `FINALIZED`, or `PUBLISHED` rows return `ALREADY_EXISTS` untouched; concurrent `P2002` inserts resolve safely to `ALREADY_EXISTS`; per-student failures do not corrupt unrelated eligible students.
- Verified M08 runtime nuances: M08 `submitGrades` increments `gradeVersion` (`1 -> 2`) and auto-completes `DefenseRecord` when all active members have `SUBMITTED` grades.

---

## 10. Examiner Workflow

1. Sign in via M01 (`/login`, HTTP-only cookies) as `EXAMINER_COMMITTEE` and navigate to `/dashboard/examiner/results` (**Result Management**).
2. In the **Ingest Submitted M08 Grades** panel (`ResultIngestionPanel`), optionally enter a `Defense Record ID` and click **Ingest Submitted Grades**.
3. Inspect scanned/eligible/created/alreadyExists/skipped/failed counts and per-student records in the table (each row keyed by student `gradeId`, including students without `universityStudentId`).
4. Open result details (`ResultDetails`) -> click **Validate result** -> optionally click **Edit individual mark** on `DRAFT` (`0..20` with optimistic `expectedVersion`) -> click **Finalize result** (`totalMark` calculated server-side).
5. Click **View history** to review immutable **Grading history** (`CREATED`, `DRAFT_UPDATED`, `FINALIZED`).

---

## 11. Department Head Workflow

1. Sign in via M01 as `DEPARTMENT_HEAD` and navigate to `/dashboard/department-head/results` (**Result Monitoring**).
2. Filter/search across all students, statuses, academic cycles, and groups; inspect breakdown, click **Validate result** (`POST /validate`), and click **View history** (`GET /history`).
3. Ingestion, individual-mark edit, and finalization controls are hidden in UI by `canIngestResults` (in `ResultIngestionPanel`) and `canEditDraft` (in `ResultDetails`, gating both **Edit individual mark** and **Finalize result**) and enforced with `403` on backend routes pending `UD-M10-06`/`UD-M10-16` confirmation.

---

## 12. Student Published-Result Workflow

1. Sign in via M01 as an active `STUDENT` with completed onboarding (`firstLoginCompleted = true`) and navigate to `/dashboard/student/results` (**My Final Results** under **My Results**).
2. `StudentResultsWorkspace` requests `GET /api/v1/results/me` (paginated at the database level).
3. Students see only their own `PUBLISHED` records with explicit publication notice, cycle dates, group name, project title, component marks, server `totalMark`, and `publishedAt` — never `DRAFT` or `FINALIZED` results or internal IDs.

---

## 13. Audit and Result-History Behavior

- Every `DRAFT` creation (`createDraftResult`), `DRAFT` individual-mark edit (`updateDraftIndividualMark`), and finalization (`finalizeResultAtomically`) runs inside a single `prisma.$transaction`:
  - Acquires `SELECT ... FOR UPDATE` row lock for updates/finalizations and validates `status === DRAFT` + matching `version`.
  - Appends one `ResultHistory` row (`CREATED`, `DRAFT_UPDATED`, or `FINALIZED`) containing `previousState`, `newState`, `version`, `resultVersion`, `actorId`.
  - Appends one `AuditLog` row (`RESULT_DRAFT_CREATED`, `RESULT_INDIVIDUAL_MARK_UPDATED`, or `RESULT_FINALIZED`) with `entityType = FINAL_RESULT`.
- `GET /api/v1/results/:resultId/history` loads the result's chronological `ResultHistory` rows from `findHistoryByResultId` and slices `page`/`limit` in memory in `result.controller.ts` (unlike `listResults` and `listPublishedResultsForStudent`, which paginate in PostgreSQL via `skip`/`take`).

---

## 14. Previously Reported Automated Testing Evidence (Distinct from Departmental Acceptance)

> **Distinction:** Automated suites below represent **previously reported engineering verification** from Phase 5.6 (`PHASE_5_PART_6_ACCEPTANCE_TEST_REPORT.md`), not newly executed checks during documentation updates and **not** a substitute for human departmental acceptance (`DAT-M10-01..15` in Section 17, which remains `PENDING`).

- **PostgreSQL Integration & E2E Acceptance (`vitest run` on `fypms_db`, 4 files):** Previously reported `14 passed, 0 failed` (`prisma-acceptance.e2e.test.ts` 3/3, `prisma-result.integration.test.ts` 5/5, `prisma-ingestion.integration.test.ts` 4/4, `prisma-student-access.integration.test.ts` 2/2).
- **Backend Unit, Security & API Suites (`tsx --test`, 7 files / 8 suites):** Previously reported `64 passed, 0 failed`.
- **Frontend UI, Behavior & Service Suites (`tsx --test`, 3 files):** Previously reported `14 passed, 0 failed`.
- **Static & Build Verification:** API `lint`/`typecheck`/`build`, Web `lint`/`tsc --noEmit`/`next build` (`36/36` pages), and `prisma validate` previously reported `exit 0`.

---

## 15. Known Limitations

- Publication endpoint (`POST /api/v1/results/:resultId/publish`) and UI publication action remain absent (`404`) pending `UD-M10-07`.
- Notification events to Module 11 (`M11`) cannot be implemented because M11 does not exist in `apps/api/src/modules/`.
- Appeal revision API/UI (`APPEAL_REVISED`) waits on M09 contract/policy confirmation (`UD-M10-10`).
- `GET /api/v1/results/:resultId/history` performs pagination slicing in memory inside `result.controller.ts` after retrieving history rows for a single result.
- Automated UI verification covers React SSR output (`renderToStaticMarkup`), client services, and Next.js production compilation rather than an interactive headless browser suite (e.g., Playwright).

---

## 16. Unresolved Decisions Summary

All unresolved policy items are tracked in the canonical register inside [`PHASE_5_PART_2_POLICY_DECISION_REGISTER.md`](PHASE_5_PART_2_POLICY_DECISION_REGISTER.md):
- Canonical IDs (`REQUIREMENTS.md`, `SECURITY.md`, `PHASE_4_PART_1.md`, `INTEGRATION_CONTRACT.md`): `UD-M10-06` (Finalizer authority), `UD-M10-07` (Publisher authority & approval workflow — release blocker), `UD-M10-13` (Active academic cycle selection/ordering), `UD-M10-15` (`DefenseRecord.examinerId` vs `Grade.examinerId`), `UD-M10-16` (Ingestion trigger authority), plus `UD-M10-01..05`, `08..12`, and `14`.
- Phase 5 open governance items (tracked outside `UD-M10-01..16`): M11 notification events/recipients (`FR-M10-17`) and departmental acceptance/production deployment sign-off authority.

---

## 17. Departmental Acceptance Scenarios (UAT Matrix)

> **Important:** Automated engineering tests passing (Section 14) do **not** constitute departmental acceptance. All scenarios below remain `NOT EXECUTED` / `PENDING` until executed and signed off by authorized department stakeholders.

| Test ID | Scenario | Preconditions | User Role | Steps | Expected Result | Actual Result | Evidence Reference | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `DAT-M10-01` | Eligible completed defense | M08 `DefenseRecord` is `COMPLETED`; assigned examiner has submitted valid grades | `EXAMINER_COMMITTEE` | Sign in -> open `/dashboard/examiner/results` -> click **Ingest Submitted Grades** | Eligible `Grade` rows ingested as `DRAFT` (`created >= 1`); 1 result per student | `NOT EXECUTED` | `result-ingestion.service.ts`; `prisma-acceptance.e2e.test.ts` (Scenario B) | `PENDING` |
| `DAT-M10-02` | Submitted grade with valid components | Defense `COMPLETED`; submitted grade has `26/27/18/17` (`30/30/20/20`) | `EXAMINER_COMMITTEE` | Ingest -> open detail -> click **Validate** -> click **Finalize** | `Validate` passes; `Finalize` sets status `FINALIZED` and server `totalMark = 88` | `NOT EXECUTED` | `grade-calculation.service.ts`; `result-finalization.service.ts` | `PENDING` |
| `DAT-M10-03` | Incomplete defense (`IN_PROGRESS`) | M08 defense has partial submissions (`status = IN_PROGRESS`) | `EXAMINER_COMMITTEE` | Run `/ingest` targeting incomplete defense ID | Zero results created (`created = 0`, `skipped >= 1`) with clear reason | `NOT EXECUTED` | `result-ingestion.service.ts#L70-L72`; `prisma-acceptance.e2e.test.ts` | `PENDING` |
| `DAT-M10-04` | Grade not submitted (`DRAFT`) | M08 defense `COMPLETED` while a student `Grade.status = DRAFT` | `EXAMINER_COMMITTEE` | Run `/ingest` targeting that defense ID | Draft grade skipped (`created = 0`, `skipped >= 1`) | `NOT EXECUTED` | `result-ingestion.service.ts#L74-L76`; `prisma-ingestion.integration.test.ts` | `PENDING` |
| `DAT-M10-05` | Invalid component mark | Upstream/edit input has out-of-range (`31` or `-1`) or missing mark | `EXAMINER_COMMITTEE` | Attempt ingestion or `/individual-mark` update (`21`) | Invalid ingestion row skipped cleanly; invalid `/individual-mark` rejected `400` | `NOT EXECUTED` | `result-individual-mark.service.ts`; `grade-calculation.service.test.ts` | `PENDING` |
| `DAT-M10-06` | Missing examiner assignment | Completed defense has `DefenseRecord.examinerId = null` | `EXAMINER_COMMITTEE` | Examiner requests `/results/ingest` with that defense ID | Access denied `403` (fail-closed) | `NOT EXECUTED` | `prisma-result.repository.ts#L283-L286`; `result-authorization.ts` | `PENDING` |
| `DAT-M10-07` | Unauthorized examiner | Defense A assigned to Examiner 1; Examiner 2 signs in | `EXAMINER_COMMITTEE` (Unassigned) | Examiner 2 attempts `GET /:id`, `POST /ingest`, `PATCH /individual-mark`, or `POST /finalize` on Defense A | All requests rejected `403 FORBIDDEN` | `NOT EXECUTED` | `result-api-security.test.ts`; `prisma-acceptance.e2e.test.ts` (Scenario A) | `PENDING` |
| `DAT-M10-08` | Duplicate ingestion | Defense A already ingested (mix of `DRAFT` edited & `FINALIZED`) | `EXAMINER_COMMITTEE` | Re-run `/ingest` twice on Defense A | Returns `created = 0`, `alreadyExists = 2`; existing marks & versions preserved | `NOT EXECUTED` | `result-ingestion.service.ts#L119-L145`; `prisma-ingestion.integration.test.ts` | `PENDING` |
| `DAT-M10-09` | Student with no published result | Student B exists with `DRAFT` / `FINALIZED` results only | `STUDENT` | Sign in -> open `/dashboard/student/results` | Page renders empty state (`No published results are available yet`); `GET /me` returns `[]` | `NOT EXECUTED` | `StudentResultsWorkspace.tsx`; `prisma-acceptance.e2e.test.ts` (Scenario E) | `PENDING` |
| `DAT-M10-10` | Student accessing own published results | Student A has a `PUBLISHED` record in DB | `STUDENT` | Sign in -> open `/dashboard/student/results` | Shows only Student A's `PUBLISHED` breakdown, total, cycle & group without internal IDs | `NOT EXECUTED` | `prisma-student-access.integration.test.ts`; `StudentResultsWorkspace.tsx` | `PENDING` |
| `DAT-M10-11` | Attempt to access another student's results | Student A logged in; Student B has a result | `STUDENT` | Request `GET /api/v1/results/me?studentId=<B>` and `GET /api/v1/results/<B_resultId>` | `?studentId` rejected `400 VALIDATION_ERROR`; `/:id` rejected `403 FORBIDDEN` | `NOT EXECUTED` | `result-request.schema.ts`; `prisma-student-access.integration.test.ts` | `PENDING` |
| `DAT-M10-12` | Concurrent result finalization | Student A result is eligible `DRAFT` at `version = 2` | `EXAMINER_COMMITTEE` | Submit two simultaneous `POST /:id/finalize` requests with `expectedVersion = 2` | One succeeds (`200`, `FINALIZED`); second fails (`409 CONFLICT`); single `FINALIZED` history row | `NOT EXECUTED` | `prisma-result.repository.ts`; `prisma-acceptance.e2e.test.ts` (Scenario C) | `PENDING` |
| `DAT-M10-13` | Result-history preservation | Student A undergoes ingestion -> individual mark edit -> finalization | `DEPARTMENT_HEAD` / `EXAMINER_COMMITTEE` | Inspect `ResultHistory` drawer/tab (`GET /:id/history`) | Shows ordered `CREATED (v1) -> DRAFT_UPDATED (v2) -> FINALIZED (v3)` with snapshots & actor | `NOT EXECUTED` | `ResultHistory.tsx`; `prisma-acceptance.e2e.test.ts` (Scenario D) | `PENDING` |
| `DAT-M10-14` | Attempt to access unpublished results | Student A has `DRAFT` (Cycle 1) and `FINALIZED` (Cycle 1) rows | `STUDENT` | Sign in -> call `GET /api/v1/results/me` & `GET /api/v1/results/:draftId` | `/me` excludes unpublished rows; `/:draftId` returns `403 FORBIDDEN` | `NOT EXECUTED` | `prisma-result.repository.ts#L183-L188`; `prisma-acceptance.e2e.test.ts` (Scenario E) | `PENDING` |
| `DAT-M10-15` | Publication attempt while policy unresolved | Result is `FINALIZED`; `UD-M10-07` remains `PENDING` | `DEPARTMENT_HEAD` / `EXAMINER_COMMITTEE` | Call `POST /api/v1/results/:id/publish` | Returns `404` (endpoint withheld until `UD-M10-07` is formally approved) | `NOT EXECUTED` | `result.routes.ts`; `result-student-access.test.ts` | `PENDING` |

---

## 18. Departmental Approval & Sign-Off Template

| Role / Stakeholder | Name | Review Scope | Decision (`APPROVED` / `REJECTED` / `PENDING`) | Date | Signature / Notes |
| --- | --- | --- | --- | --- | --- |
| **Department Head** | | Policy resolution (`UD-M10-06/07/13/15/16`) & UAT sign-off | `PENDING` | | |
| **Examiner Committee Representative** | | Ingestion, readiness, mark edit & finalization UAT | `PENDING` | | |
| **M08 Owner** | Habtamu Shewamene | Upstream M08-to-M10 contract alignment | `PENDING` | | |
| **M02 Owner** | Kalkidan Tamene | Cycle, Student & Group contract alignment | `PENDING` | | |
| **M10 Owner** | Habtamu Befekadu | Implementation & automated verification delivery | `READY FOR REVIEW` | 2026-12-16 | Pre-publication implementation verified; `/publish` blocked on `UD-M10-07` |

---

## 19. Pre-Release Departmental Readiness Checklist

- [x] M01 authentication, active account check, and `firstLoginCompleted` enforced on all M10 endpoints.
- [x] M02 student profile resolution, group/cycle alignment, and non-assumption of `AcademicCycle.isActive` verified.
- [x] M08 `1:N` `DefenseRecord -> Grade` ingestion and `sourceGradeVersion` concurrency guard verified.
- [x] `30/30/20/20 = 100` weights, zero validity, and server-side total calculation verified.
- [x] PostgreSQL migration, constraints, row-locking transactions, `ResultHistory`, and `AuditLog` verified.
- [x] Student `/me` isolation, strict IDOR rejection, and unpublished result suppression verified.
- [ ] `UD-M10-06`, `UD-M10-07`, `UD-M10-13`, `UD-M10-15`, `UD-M10-16` formally confirmed (`PENDING`).
- [ ] Approved publication endpoint (`POST /api/v1/results/:resultId/publish`) implemented & tested (`BLOCKED on UD-M10-07`).
- [ ] M11 notification contract defined and integrated (`BLOCKED — M11 unavailable`).
- [ ] Human departmental acceptance tests `DAT-M10-01..15` executed and signed off (`PENDING`).
