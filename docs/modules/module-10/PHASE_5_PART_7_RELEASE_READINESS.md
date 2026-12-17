# Module 10 — Phase 5.7: Final Release Readiness and Handover

**Document ID:** `M10-P5-007`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Module Owner:** Habtamu Befekadu  
**Branch:** `feature/grade-calculation-result-publication`  
**Final Classification:** **B. FUNCTIONALLY COMPLETE — RELEASE BLOCKED** *(Approved baseline requirements and full pre-publication M01 -> M02 -> M08 -> M10 workflow are implemented and verified; unresolved stakeholder policy `UD-M10-07`, missing M11 notification contract, pending policy items `UD-M10-06`/`13`/`15`/`16`, and pending human departmental UAT sign-off prevent production release)*

---

## 1. Module Scope and Responsibilities

Module 10 ingests submitted final-defense grading records from Module 8, validates grading component bounds (`30/30/20/20 = 100`), computes authoritative totals server-side, manages provisional `DRAFT` individual-mark edits, atomically finalizes per-student `FinalResult` rows with full `ResultHistory` and `AuditLog` persistence, and serves `PUBLISHED` results exclusively to authenticated owning students. Result publication (`/publish`) and M11 notifications remain withheld until policies and contracts are approved.

---

## 2. Implemented Functionality

- Pure calculation & validation (`grade-calculation.service.ts`), readiness verification (`result-validation.service.ts`), provisional `DRAFT` individual-mark adjustment (`result-individual-mark.service.ts`), idempotent multi-student M08 ingestion (`result-ingestion.service.ts`), atomic finalization (`result-finalization.service.ts`), and scoped query/student services (`result-query.service.ts`).
- `PrismaResultRepository` + `prisma-result.mapper.ts` with PostgreSQL `$transaction`, `SELECT ... FOR UPDATE`, `P2002` race recovery, and `createModule10Repository` repository mode guard.
- Examiner workspace (`/dashboard/examiner/results`), Department Head monitoring workspace (`/dashboard/department-head/results`), and Student results dashboard (`/dashboard/student/results`).

---

## 3. Approved Policies

Verified baseline rules traced directly to `docs/Final_Year_Project_Management_System_Requirements.pdf`:
- Component weights: `Documentation (30) + Implementation (30) + Proposal (20) + Individual (20) = 100`.
- Server-computed authoritative `totalMark`, zero mark validity, preservation of original history/audit on finalization and appeal revisions (`BR-17`, `BR-18`), and strict exclusion of unpublished results from students.

---

## 4. Outstanding Policy Decisions

Tracked in full inside [`PHASE_5_PART_2_POLICY_DECISION_REGISTER.md`](PHASE_5_PART_2_POLICY_DECISION_REGISTER.md):
- **`UD-M10-07` (Release Blocker):** Publisher role, secondary approval workflow, and reversal rules for `FINALIZED -> PUBLISHED`.
- **`UD-M10-06`:** Authoritative role(s) for result finalization (`EXAMINER_COMMITTEE` vs `DEPARTMENT_HEAD`).
- **`UD-M10-13`:** Active/default `AcademicCycle` selection without `isActive` column.
- **`UD-M10-15`:** Strict `DefenseRecord.examinerId` vs `Grade.examinerId` fallback.
- **`UD-M10-16`:** Authorized ingestion triggers (manual examiner vs department head vs M08 event).
- **`UD-M10-01..05`, `08..12`, `14`, plus Phase 5 Governance Items:** Precision/rounding, letter grades, individual mark entry permanence, weekly advisor reports confirmation, appeal revision rules (M09), M11 notification events (`FR-M10-17`), and departmental acceptance/deployment sign-off authority (canonical IDs in `REQUIREMENTS.md`/`SECURITY.md`/`INTEGRATION_CONTRACT.md` span `UD-M10-01` through `UD-M10-16`).

---

## 5. API Inventory (`/api/v1/results`)

- Implemented (`8` routes): `GET /`, `GET /me`, `POST /ingest`, `GET /:resultId`, `POST /:resultId/validate`, `PATCH /:resultId/individual-mark`, `POST /:resultId/finalize`, `GET /:resultId/history`.
- Blocked (`1` route): `POST /api/v1/results/:resultId/publish` (intentionally returns `404` pending `UD-M10-07`).

---

## 6. Database and Migration Inventory

- Schema (`apps/api/prisma/schema.prisma`): Enums `ResultStatus`, `ResultHistoryAction` (includes `CREATED`, `DRAFT_UPDATED`, `FINALIZED`, `PUBLISHED`, `APPEAL_REVISED`); Models `FinalResult`, `ResultHistory`.
- Shared M01 `AuditAction` (`apps/api/src/shared/enums/audit.enum.ts`): Currently implements `RESULT_DRAFT_CREATED`, `RESULT_INDIVIDUAL_MARK_UPDATED`, and `RESULT_FINALIZED` with `AuditEntityType.FINAL_RESULT`. Unlike `ResultHistoryAction.PUBLISHED` (already defined in `schema.prisma`), `AuditAction.RESULT_PUBLISHED` does **not** yet exist and may be required when publication (`UD-M10-07`) is approved and implemented in Phase 5.4.
- Migration applied & validated: `apps/api/prisma/migrations/20261216170232_add_module10_grade_calculation_results/migration.sql` (unique `gradeId`, unique `(defenseRecordId, studentProfileId)`, unique `(studentProfileId, academicCycleId)`).
- Schema validation status: Previously verified via `npm run prisma:validate --workspace=apps/api` (`exit 0`).

---

## 7. M01 / M02 / M08 / M11 Integration Status

| Dependency | Integration Status | Evidence / Blocker |
| --- | --- | --- |
| **M01** (`identity-access-mngt`) | **Integrated & Verified** | Real cookie/Bearer `authenticate`, `requireFirstLoginComplete`, `User.isActive`, and `AuditLog` verified in `prisma-acceptance.e2e.test.ts` |
| **M02** (`academic-administration`) | **Integrated & Verified** | Uses `AcademicCycle`, `ProjectGroup`, `GroupMember`, `Student`, and approved `ProjectTitle`; no invalid `isActive` flag assumed (`UD-M10-13` cycle defaults pending) |
| **M08** (`final-defense-grading`) | **Integrated & Verified** | Real M08 `DefenseRecord` -> `1:N Grade` (`gradeVersion`, `COMPLETED`/`IN_PROGRESS`) -> `GradeComponent` verified without modifying M08 (`UD-M10-15`/`16` policy pending) |
| **M11** (`notifications`) | **BLOCKED (Unavailable)** | No M11 module or contract exists in `apps/api/src/modules/`; M10-to-M11 specification documented in [`PHASE_5_PART_5_M11_NOTIFICATION_INTEGRATION.md`](PHASE_5_PART_5_M11_NOTIFICATION_INTEGRATION.md) |

---

## 8. Authorization and Security Controls

Enforced server-side across middleware + `result-authorization.ts` + Zod `.strict()` schemas + Prisma queries: fail-closed `EXAMINER_COMMITTEE` scoping via `DefenseRecord.examinerId`, explicit `SUPER_ADMIN` write denial, `DEPARTMENT_HEAD` read/validate monitoring isolation, strict `403 FORBIDDEN` denial for `ADVISOR` and `PROPOSAL_COMMITTEE` across all routes (future advisor advisee-read policy remains unapproved in `SECURITY.md`), student `GET /me` profile resolution via `userId` (`status = PUBLISHED` DB filter + stripped payload + IDOR parameter rejection), and hard crash protection if `MODULE10_MOCK_MODE=true` is set in `production`.

---

## 9. Automated Test Evidence

Previously reported automated verification from Phase 5.6 ([`PHASE_5_PART_6_ACCEPTANCE_TEST_REPORT.md`](PHASE_5_PART_6_ACCEPTANCE_TEST_REPORT.md) — no application code changed since those runs):
- **92 / 92 automated tests passed (`exit 0`)**: 14 PostgreSQL integration/E2E (`vitest`, 4 files), 64 backend unit/API/security (`tsx --test`, 8 suites), 14 frontend service/behavior/UI (`tsx --test`, 3 files).
- API `lint`/`typecheck`/`build`, Web `lint`/`tsc --noEmit`/`next build` (`36/36` pages), and `prisma validate` reported `exit 0`.

---

## 10. Departmental Acceptance Status

- **`PENDING`:** Human departmental UAT scenarios (`DAT-M10-01..15` in [`PHASE_5_PART_1_ACCEPTANCE_PACKAGE.md`](PHASE_5_PART_1_ACCEPTANCE_PACKAGE.md)) remain `NOT EXECUTED` and await stakeholder execution and sign-off.

---

## 11. Deployment Requirements

- Node.js runtime capable of running `apps/api` (`node dist/server.js`) and `apps/web` (`next start`).
- PostgreSQL database (`fypms_db` / production instance) reachable via `DATABASE_URL`.
- Upstream M01, M02, M03, and M08 tables deployed and migrated prior to M10 migration.

---

## 12. Configuration Requirements

- Backend (`apps/api/src/config/env.ts`): `NODE_ENV=production`, strong `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` (>= 32 chars), explicit `CORS_ORIGIN`, `JWT_COOKIE_SECURE=true` under HTTPS, **`MODULE10_MOCK_MODE=false`** (startup fails if `true` in production).
- Frontend (`apps/web/src/config/env.ts`): Valid `NEXT_PUBLIC_API_URL`, **`NEXT_PUBLIC_MODULE10_MOCK_MODE=false`** (`isModule10MockEnabled` automatically evaluates to `false` outside development).

---

## 13. Migration Requirements

- Apply pending Prisma migrations in order (`npx prisma migrate deploy` inside `apps/api`) ensuring `20261216170232_add_module10_grade_calculation_results` creates `FinalResult` and `ResultHistory` cleanly after M08's `20261215231500_add_final_defense_grading`.
- Never reset or drop existing departmental data in `fypms_db`.

---

## 14. Operational Risks

- **Publication Gap Risk:** Examiners can finalize grades, but results cannot transition to `PUBLISHED` via UI/API until `UD-M10-07` is resolved and implemented (preventing premature student release).
- **Examiner Assignment Mismatch (`UD-M10-15`):** Reassigning `DefenseRecord.examinerId` in M08 immediately revokes the prior examiner's M10 access (`fail-closed`).
- **Missing Appeals & Notifications (`M09` / `M11`):** Students cannot trigger automated notifications or in-app appeals until M09 and M11 exist.

---

## 15. Known Limitations

- Publication endpoint (`POST /api/v1/results/:resultId/publish`) and UI triggers withheld (`404`).
- No M11 notification delivery or M09 appeal endpoint (`APPEAL_REVISED` exists in schema only).
- No automated letter grades/GPA (`UD-M10-12`) or Playwright headless browser E2E run yet.

---

## 16. Rollback Considerations

- M10 backend routes are isolated under `/api/v1/results`; database changes are additive (`FinalResult`, `ResultHistory`, `AuditAction` enum additions) and do not alter M01, M02, or M08 tables.
- Pre-publication deployment can be rolled back cleanly at application/router level before result records are finalized, preserving M08 source `Grade` rows intact.

---

## 17. Handover Instructions

1. Review [`PHASE_5_PART_1_ACCEPTANCE_PACKAGE.md`](PHASE_5_PART_1_ACCEPTANCE_PACKAGE.md) and schedule departmental UAT session (`DAT-M10-01..15`).
2. Obtain written Department Head decisions for `UD-M10-06`, `UD-M10-07`, `UD-M10-13`, `UD-M10-15`, and `UD-M10-16` using [`PHASE_5_PART_2_POLICY_DECISION_REGISTER.md`](PHASE_5_PART_2_POLICY_DECISION_REGISTER.md).
3. Once `UD-M10-07` is approved and M11 notification contract is published, implement Phase 5.4 (`/publish`), Phase 5.5 (M11 dispatch), and re-run Phase 5.6 checks prior to staging/production cutover.

---

## 18. Final Readiness Checklist & Recommendation

| Requirement | Status |
| --- | --- |
| Core result calculation | `PASS` |
| M08 ingestion | `PASS` |
| Examiner workflow | `PASS` |
| Department Head workflow | `PASS` |
| Student result access | `PASS` |
| Finalization authorization | `PENDING` |
| Publication authorization | `BLOCKED` |
| Publication workflow | `BLOCKED` |
| Academic cycle policy | `PENDING` |
| Examiner assignment policy | `PENDING` |
| Ingestion trigger policy | `PENDING` |
| M11 notification integration | `BLOCKED` |
| Audit/history integrity | `PASS` |
| Security tests | `PASS` |
| PostgreSQL integration tests | `PASS` |
| Cross-module acceptance | `PASS` |
| Departmental sign-off | `PENDING` |
| Production deployment readiness | `BLOCKED` |

**Final Classification Recommendation:** **`B. FUNCTIONALLY COMPLETE — RELEASE BLOCKED`**  
Module 10 should **not** be cut over for full end-to-end production result publication until `UD-M10-07` (publisher policy), M11 notification integration, remaining role/cycle policy confirmations (`UD-M10-06/13/15/16`), and human departmental UAT sign-off are formally completed.
