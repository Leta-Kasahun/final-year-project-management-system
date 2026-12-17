# Module 10 — Phase 4.7: Acceptance Testing and Cross-Module Integration

**Document ID:** `M10-P4-007`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Branch:** `feature/grade-calculation-result-publication`  
**Acceptance Status:** Accepted for M01 -> M02 -> M08 -> M10 Pre-Publication Workflows & Student Published Result Access (`UD-M10-07` & M11 Notifications Remain Formal Release Blockers for Automated End-to-End Publication)

---

## 1. Acceptance Testing Scope & Cross-Module Dependencies

Phase 4.7 validated the integrated Module 10 pipeline end-to-end against real PostgreSQL (`fypms_db`) and sibling modules without modifying M02 or M08 source code or migrations:

- **M01 (`identity-access-mngt`):** Real HTTP authentication (`POST /api/v1/auth/login`), HTTP-only cookie (`access_token`) & Bearer JWT validation (`authenticate`), `requireFirstLoginComplete`, `User.isActive`, and `authorize(...)` RBAC.
- **M02 (`academic-admin` & group/title models):** Real Prisma-persisted `AcademicCycle` (no `isActive` assumption), `Student` (`id`, `userId`) + `User` (`id`, nullable `studentId`), `ProjectGroup`, `GroupMember`, `TitleSubmissionRound`, and approved `ProjectTitle`.
- **M08 (`final-defense-grading`):** Real HTTP routes (`POST /api/v1/defenses`, `PUT /api/v1/defenses/:id/grades`, `POST /api/v1/defenses/:id/grades/submit`, `PATCH /api/v1/defenses/:id`) generating `DefenseRecord`, multi-student `Grade` rows, `GradeComponent` records (`30/30/20/20`), and `gradeVersion` increments.
- **M10 (`grade-calculation-result-publication`):** Real HTTP endpoints (`POST /api/v1/results/ingest`, `GET /api/v1/results`, `GET /api/v1/results/:resultId`, `POST /api/v1/results/:resultId/validate`, `PATCH /api/v1/results/:resultId/individual-mark`, `POST /api/v1/results/:resultId/finalize`, `GET /api/v1/results/:resultId/history`, `GET /api/v1/results/me`), withheld `POST /api/v1/results/:resultId/publish` (`404`), `PrismaResultRepository` vs `MockResultRepository` factory, and Next.js frontend UI components/services/routes.

---

## 2. Environment, Runtime Configuration & Non-Sensitive Test Accounts

- **Database:** Live PostgreSQL (`fypms_db` on `localhost:5432`) with all existing migrations applied; test fixtures are isolated per run and cleaned up in `afterAll`.
- **Backend Server Mode:** In-process Express server created in [`prisma-acceptance.e2e.test.ts`](file:///home/hab/Documents/projects/final%20project/final-year-project-management-system/apps/api/src/modules/grade-calculation-result-publication/tests/prisma-acceptance.e2e.test.ts) using real `/api/v1/auth`, `/api/v1/defenses`, and `/api/v1/results` routers with `NODE_ENV=test` and PostgreSQL persistence (`RESULT_REPOSITORY_MODE=prisma`).
- **Frontend Mock Guard:** `isModule10MockEnabled` evaluates strictly to `false` unless both `NODE_ENV === "development"` and `NEXT_PUBLIC_MODULE10_MOCK_MODE === "true"`.
- **Non-Sensitive Test Account Roles Covered (no raw passwords or tokens logged):**
  - Assigned `EXAMINER_COMMITTEE` examiner (authenticated via `POST /api/v1/auth/login` HTTP-only cookies)
  - Unassigned `EXAMINER_COMMITTEE` examiner (cookie login, assigned to separate Defense D)
  - `DEPARTMENT_HEAD` (cookie login, schedules defenses in M08 & reads/validates/audits history in M10)
  - `STUDENT` accounts: Student A (with `universityStudentId`, in completed Defense A & published Cycle 2 group), Student B (null `universityStudentId`, in completed Defense A & unpublished Cycle 2 control), plus isolated edge/control students for `IN_PROGRESS`, `DRAFT`, inactive/missing/mismatched-component/conflict scenarios, and an incomplete-first-login `STUDENT` account.
  - Denied roles: `SUPER_ADMIN` (cookie login), `ADVISOR`, and `PROPOSAL_COMMITTEE`.

---

## 3. Acceptance Scenarios & Expected Outcomes

| Scenario | Description | Expected Outcome | Status |
| --- | --- | --- | --- |
| **Scenario A** | M01 auth/first-login & M10 RBAC boundaries | `401` unauthenticated, `403` incomplete first-login, `403` non-examiner on `/ingest`/`/finalize`/unassigned defense, `400` on tampered `examinerId` | **Passed** |
| **Scenario B** | M02 setup -> real M08 scheduling/submission/completion -> M10 concurrent & repeated ingestion | Creates 1 `DRAFT` per eligible submitted `Grade` with `sourceGradeVersion = 2`, tolerates nullable `universityStudentId`, concurrent `P2002` resolves cleanly, `IN_PROGRESS`/`DRAFT`/invalid components skipped, partial failures isolated | **Passed** |
| **Scenario C** | Validation, isolated individual-mark edit, and atomic concurrent finalization | Validation reports `ready: true` cleanly, individual mark edit (`0..20`) updates only Student A (`version: 2`, leaving Student B untouched), stale `expectedVersion` & upstream `sourceGradeVersion` drift rejected `409`, concurrent finalize yields `[200, 409]`, `totalMark = 85` computed server-side | **Passed** |
| **Scenario D** | Audit trail, immutable history & withheld publication guard | Chronological `ResultHistory` (`CREATED v1 -> DRAFT_UPDATED v2 -> FINALIZED v3`), `AuditLog` entries for all transitions, finalized rows resist edits/re-ingestion (`409`), withheld `/publish` returns `404` | **Passed** |
| **Scenario E** | Two-student `/me` isolation, unpublished protection & repository modes | Student A sees only Cycle 2 `PUBLISHED` result (never `DRAFT`/`FINALIZED` Cycle 1 rows or Student B rows); Student B sees empty published list; `?studentId=...` rejected `400`; all 11 internal FK/audit/examiner fields omitted; `getResultRepository("prisma")` vs `getResultRepository("mock")` validated | **Passed** |
| **Scenario F** | Frontend SSR/service checks & build integrity | `ResultManagementWorkspace` omits `"Development mode."` when mock mode disabled, mounts `ResultIngestionPanel` only for `EXAMINER_COMMITTEE`, `StudentResultsView` enforces published-only notice/pagination, and Next.js builds `/dashboard/examiner/results`, `/dashboard/department-head/results`, and `/dashboard/student/results` | **Passed** |

---

## 4. Exact Execution & Verification Results

All checks below ran after the final code edits and exited `0`:

1. **PostgreSQL Cross-Module & Integration Suites (`vitest run`, `fypms_db`):** **4/4 files passed, 14/14 tests passed (`exit 0`)**
   - `prisma-acceptance.e2e.test.ts`: **3 passed, 0 failed** (Scenarios A & B, C & D, E & Repository Modes)
   - `prisma-result.integration.test.ts`: **5 passed, 0 failed**
   - `prisma-ingestion.integration.test.ts`: **4 passed, 0 failed**
   - `prisma-student-access.integration.test.ts`: **2 passed, 0 failed**
2. **Backend Unit, Security & API Suites (`tsx --test` across 7 files, 8 suites):** **64 passed, 0 failed (`exit 0`)**
   - `grade-calculation.service.test.ts` (24/24), `result-finalization.service.test.ts` (10/10), `result-ingestion.service.test.ts` (6/6 across service + RBAC suites), `result-student-access.test.ts` (2/2), `mock-result.repository.test.ts` (13/13), `result-api.test.ts` (5/5), `result-api-security.test.ts` (4/4).
3. **Frontend Component, Behavior & Service Suites (`tsx --test` across 3 files):** **14 passed, 0 failed (`exit 0`)**
   - `result.service.test.ts`, `result-behavior.test.ts`, `result-ui.test.ts` (including Scenario F mock-mode suppression & role gating check).
4. **Lint, Typecheck & Production Builds (all `exit 0`):**
   - `npm run lint --workspace=apps/api` — **Passed**
   - `npm run typecheck --workspace=apps/api` — **Passed**
   - `npm run build --workspace=apps/api` — **Passed**
   - `npm run lint --workspace=apps/web` — **Passed**
   - `npm exec --workspace=apps/web -- tsc --noEmit` — **Passed**
   - `npm run build --workspace=apps/web` — **Passed** (`36/36` static pages generated including `/dashboard/examiner/results`, `/dashboard/department-head/results`, and `/dashboard/student/results`)
   - `git diff --check` — **Passed** (`exit 0`)

---

## 5. Cross-Module Contract Findings & Test Alignment

No Module 10 runtime defect was discovered during cross-module acceptance testing. Two real M08 runtime contracts verified in HTTP E2E runs (`defense-mutation.repository.ts`):

1. **Upstream `gradeVersion` Lifecycle:** M08 `POST /api/v1/defenses` initializes empty `Grade` rows at `gradeVersion = 1`, and `POST /api/v1/defenses/:id/grades/submit` increments `gradeVersion` to `2`. M10 faithfully snapshots `sourceGradeVersion = 2` on ingestion and enforces matching version checks during `finalizeResultAtomically`.
2. **Automatic M08 Defense Completion vs. In-Progress Semantics:** In M08 (`defense-mutation.repository.ts`), `submitGrades` checks whether all active `GroupMember` students in the group have `GradeStatus.SUBMITTED`. For single-member groups, submitting immediately transitions the `DefenseRecord` to `COMPLETED`, and M08 returns `409 Conflict` if a subsequent `PATCH /defenses/:id` tries to move a `COMPLETED` defense back to `IN_PROGRESS`. For multi-member groups where only a subset submits, M08 transitions `SCHEDULED -> IN_PROGRESS`. `Defense B` in [`prisma-acceptance.e2e.test.ts`](file:///home/hab/Documents/projects/final%20project/final-year-project-management-system/apps/api/src/modules/grade-calculation-result-publication/tests/prisma-acceptance.e2e.test.ts) was aligned to use a two-member group with single-member grade submission so M08 stays genuinely `IN_PROGRESS` while producing an uningestible submitted grade for M10 to skip. M08 and M02 files were not modified.
3. **M01 Rate Limiter Budget:** M01 `authRateLimiter` limits `/api/v1/auth/login` to `10` requests per `15`-minute IP window (`rate-limit.middleware.ts`), cleanly handling cookie logins for the primary acceptance personas while secondary RBAC tokens test middleware validation directly.

---

## 6. Database Integrity, Concurrency & Security Summary

- **Database Integrity:** Enforced via PostgreSQL foreign keys and `FinalResult` uniqueness constraints (`gradeId @unique`, `@@unique([defenseRecordId, studentProfileId])`, `@@unique([studentProfileId, academicCycleId])`). Concurrent ingestion of multi-student Defense A safely handled `P2002` conflicts with zero duplicate rows.
- **Row-Level Concurrency:** Concurrent `POST /finalize` calls resolved atomically via `SELECT ... FOR UPDATE` (`[200, 409]`), writing exactly one `FINALIZED` `ResultHistory` and one `AuditLog`.
- **Privacy & Security:** Student `GET /api/v1/results/me` never leaked unpublished results, cross-student records, internal foreign-key IDs, or examiner identities, and `POST /api/v1/results/:resultId/publish` remained unmounted (`404`).

---

## 7. Remaining Open Policy Decisions & Known Limitations

- **Unresolved Policy Blockers:** `UD-M10-07` (authorizing role/workflow for `FINALIZED -> PUBLISHED`) and the missing Module 11 (`M11`) notification contract prevent enabling automated result publication and release notifications. Other deferred items: `UD-M10-06`, `UD-M10-13`, `UD-M10-15`, `UD-M10-16`.
- **Testing Boundary Note:** Frontend verification ran via React server-side markup tests (`tsx --test`) and full Next.js production build (`next build`) rather than an interactive headless browser (Playwright) session against running API/web dev servers.

---

## 8. Final Acceptance Decision

- **Pre-Publication End-to-End Scope (M01 -> M02 -> M08 -> M10 Draft Ingestion -> Validation -> Individual Mark Edit -> Finalization -> Student Published Read):** **ACCEPTED** for release readiness on `feature/grade-calculation-result-publication`.
- **Full Publication & Notification Scope (`FINALIZED -> PUBLISHED` + M11 Notifications):** **WITHHELD BY POLICY** pending stakeholder resolution of `UD-M10-07` and M11 integration.
