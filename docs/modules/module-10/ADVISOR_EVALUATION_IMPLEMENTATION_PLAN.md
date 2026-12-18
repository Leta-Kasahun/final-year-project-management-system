# Module 10 Advisor Evaluation — Implementation Plan

**Document ID:** M10-AE-PLAN-001  
**Phase:** 0 — Ordered implementation proposal  
**Status:** Planning only; implementation requires separate approval  
**Depends on:** `ADVISOR_EVALUATION_REQUIREMENTS.md`, `ADVISOR_EVALUATION_DESIGN.md`, `ADVISOR_EVALUATION_API_CONTRACT.md`

## 1. Guardrails

- Do not change M02 or M08 implementation, schemas, contracts, or migrations.
- Do not reuse M07 weekly StudentEvaluation as final Advisor Evaluation.
- Do not alter existing published rows or recalculate published totals.
- Preserve existing DRAFT/FINALIZED result records and retain their prior Individual mark/history. No silent backfill or overwrite.
- Keep the overall grade at 100: `30 + 30 + 20 + Advisor Evaluation 20`.
- Do not commit, push, change branches, or run migrations until separately approved.
- Preserve unrelated untracked `next`, `web@0.1.0`, and the previously created `ADVISOR_EVALUATION_PHASE_1_ANALYSIS.md`.

## 2. Phase gates

### Phase 0 — Requirements and contracts (this deliverable)

Approve scoring/source ownership, CP6 shared behavior, Advisor/Head roles, lifecycle, cycle semantics, data/API/UI contracts, and compatibility boundaries.

**Exit:** mentor/Department Head approve the four Phase 0 docs; unresolved choices in the requirements section are resolved or explicitly deferred with safe defaults.

### Phase 1 — Resolve blocked policy decisions and compatibility transition

Before code/schema work, obtain decisions on:

- mark precision/rounding;
- exact current-cycle resolution if date ranges overlap;
- eligible roster snapshot timing;
- assignment change behavior;
- incomplete draft vs submission rules;
- edit-after-submit, rejection/return, resubmission, and post-approval correction;
- treatment of existing current-cycle DRAFT and FINALIZED results;
- published CP visibility and comment privacy.

Write an approved transition matrix for existing current-cycle results. Analyze representative data without modifying it. Define effective-cycle gate so legacy results cannot be reinterpreted.

**Exit:** no unresolved decision that could change schema, grade calculation, authorization, or historical data.

### Phase 2 — Additive persistence contract

Implement only after Phase 1 approval:

- Add M10 `AdvisorFinalEvaluation`, per-student CP1–CP5 rows, and append-only history/audit.
- Add nullable M10 source-version/link fields for `FinalResult` and result-history snapshots.
- Add constraints/indexes for group/cycle relationship and unique evaluation-student rows; exact evaluation revision uniqueness follows approved lifecycle policy.
- Generate a new forward-only migration; do not edit or replay old migrations.
- No data migration of existing DRAFT/FINALIZED/PUBLISHED rows without explicit approval.

### Phase 3 — Advisor evaluation backend

- Implement DTOs, strict Zod validation, repository operations and service state transitions.
- Resolve Advisor profile from authenticated User ID and verify current M02 assignment on every Advisor operation.
- Implement Department Head department-wide listing/read/approval scope.
- Persist actor, timestamps, versioned snapshots, audit history in the same transactions as state changes.
- Keep rejection/reopen/resubmission absent unless Phase 1 approves them.

### Phase 4 — M10 result source integration

- Update current-cycle ingestion so M08 Individual is not authoritative, while preserving all three M08 marks and idempotent `gradeId` behavior.
- Permit DRAFT result creation before Advisor Evaluation is approved, but return explicit not-ready state.
- Update validation/finalization so matching approved evaluation and exact version are checked and consumed atomically; calculate Individual from CP1–CP6, then keep the existing four-component total.
- Disable/reject M10 examiner Individual edits for evaluation-backed current-cycle results.
- Preserve existing finalized/published results; gate any DRAFT/FINALIZED transition with the approved data treatment.
- Extend history, audit, mappers, repository interfaces, mocks, and student-safe DTOs.

### Phase 5 — Advisor and Department Head UI

- Build Advisor assigned-groups list, group score entry, save/submit workflow and history.
- Build Department Head review list/detail and version-specific approve action.
- Update existing examiner/Head result workspace, readiness display, history and student published breakdown.
- Add navigation and endpoint constants; display as “Advisor Evaluation” only for the applicable effective-cycle policy.
- Keep student access limited to own published results.

### Phase 6 — Integration, migration rehearsal, and acceptance

- Run unit/API/security tests, Prisma integration tests, cross-module M08→M10 acceptance tests, frontend behavior/UI tests, typecheck, lint, and builds.
- Rehearse the additive migration on an isolated disposable test database only after migration is authorized; verify old rows remain unchanged.
- Verify publish remains immutable and no test/environment operation can touch production data.
- Update current M10 documents to match actual permission/routes and approved new contract.
- Obtain Department Head acceptance before deployment. No deployment is included in this plan.

## 3. Exact expected file changes by implementation phase

The lists below are scope forecasts, not authorization to edit these files now. New files are labeled **new**. M02 and M08 paths are explicitly excluded.

### Phase 0 documentation (current task)

- **New** `docs/modules/module-10/ADVISOR_EVALUATION_REQUIREMENTS.md`
- **New** `docs/modules/module-10/ADVISOR_EVALUATION_DESIGN.md`
- **New** `docs/modules/module-10/ADVISOR_EVALUATION_API_CONTRACT.md`
- **New** `docs/modules/module-10/ADVISOR_EVALUATION_IMPLEMENTATION_PLAN.md`

### Phase 1 policy approval / no source changes

- Update the four documents above if mentor decisions change requirements.
- Reconcile existing M10 docs only if explicitly in scope: `docs/modules/module-10/REQUIREMENTS.md`, `BUSINESS_RULES.md`, `DATABASE_DESIGN.md`, `API_DESIGN.md`, `FRONTEND_DESIGN.md`, `INTEGRATION_CONTRACT.md`, `SECURITY.md`, `TEST_PLAN.md`, `PHASE_5_PART_2_POLICY_DECISION_REGISTER.md`, `PHASE_5_PART_3_APPROVED_POLICY_IMPLEMENTATION.md`, and release handover docs.

### Phase 2 schema and migration (only after approval)

- Existing: `apps/api/prisma/schema.prisma`
- **New:** `apps/api/prisma/migrations/<timestamp>_add_advisor_final_evaluation/migration.sql`
- Generated client output: `apps/api/src/generated/prisma/**` (use project Prisma tooling; do not hand-edit generated files)

### Phase 3 Advisor evaluation backend (M10 only)

- Existing: `apps/api/src/app.ts` (only if mounting a separate route)
- Existing: `apps/api/src/modules/grade-calculation-result-publication/index.ts`
- Existing exports as required: `controllers/index.ts`, `routes/index.ts`, `schemas/index.ts`, `services/index.ts`, `types/index.ts`, `repository/index.ts`
- Existing: `routes/result.routes.ts`, `controllers/result.controller.ts`, `schemas/result-request.schema.ts`, `services/result-authorization.ts`, `repository/result.repository.interface.ts`
- **New:** `schemas/advisor-evaluation.schema.ts`, `types/advisor-evaluation.types.ts`, `services/advisor-evaluation.service.ts`, `repository/advisor-evaluation.repository.ts` (or a bounded M10 Prisma repository implementation)
- Tests: **new** advisor evaluation service/API/security tests under the M10 module's existing test conventions
- Do not edit `apps/api/src/modules/academic-administration/**`, `apps/api/src/modules/advisor-supervision/**`, or `apps/api/src/modules/final-defense-grading/**`.

### Phase 4 result integration (M10 only)

- Existing: `constants/grading.constants.ts`
- Existing: `types/grading.types.ts`, `types/result.types.ts`, `types/integration.types.ts`
- Existing: `schemas/result.schema.ts`, `schemas/result-request.schema.ts`
- Existing: `services/grade-calculation.service.ts`, `result-ingestion.service.ts`, `result-individual-mark.service.ts`, `result-validation.service.ts`, `result-finalization.service.ts`, `result-query.service.ts`, `result-authorization.ts`
- Existing: `repository/result.repository.interface.ts`, `prisma-result.mapper.ts`, `prisma-result.repository.ts`, `mock-result.repository.ts`, `mocks/result.fixtures.ts`
- Existing tests to update: `services/grade-calculation.service.test.ts`, `services/result-ingestion.service.test.ts`, `services/result-finalization.service.test.ts`, `tests/prisma-ingestion.integration.test.ts`, `tests/prisma-result.integration.test.ts`, `tests/prisma-acceptance.e2e.test.ts`, `tests/result-api-security.test.ts`, `tests/prisma-student-access.integration.test.ts`
- **New** focused source-version/finalization integration tests if existing suites cannot isolate the new behavior
- Do not edit M08 handoff types or implementation; M10 reads the existing M08 data model and chooses the approved source policy itself.

### Phase 5 frontend (M10 feature only)

- Existing shared wiring: `apps/web/src/constants/endpoints.ts`, `routes.ts`, `navigation.ts`
- Existing M10 contracts: `features/grade-calculation-result-publication/types/grading.types.ts`, `types/result.types.ts`, `schemas/result.schema.ts`, `constants/grading.constants.ts`, `services/result.service.ts`, `hooks/use-result-mutations.ts`, `hooks/use-result-queries.ts`, `utils/result-permissions.ts`, `constants/result-query-keys.ts`
- Existing M10 result UI: `components/ResultManagementWorkspace.tsx`, `ResultDetails.tsx`, `IndividualMarkDialog.tsx`, `FinalizationReadiness.tsx`, `GradeBreakdown.tsx`, `ResultHistory.tsx`, `StudentResultsWorkspace.tsx`, `ResultTable.tsx`
- **New** Advisor evaluation components/service/hooks/types under `apps/web/src/features/grade-calculation-result-publication/`
- **New** Advisor page under `apps/web/src/app/(dashboard)/dashboard/advisor/evaluations/page.tsx`
- Tests to update: `utils/result-behavior.test.ts`, `services/result.service.test.ts`, `components/result-ui.test.ts`; add focused Advisor evaluation behavior/UI tests
- Reuse existing shared form, error, button, and table primitives; follow current theme and role navigation patterns.

### Phase 6 tests and documentation

- Update M10 docs listed in Phase 1 policy section to state actual current permissions, then document the approved advisor lifecycle and compatibility behavior.
- Update the listed M10 tests and add migration acceptance coverage. No M02/M08 code or tests are edited.

## 4. Required test and acceptance matrix

| Concern | Required verification |
| --- | --- |
| Scoring | CP1–CP6 min/max, boundaries, null/missing/non-finite invalid values, precision, derived sum exactly 0–20 |
| Shared CP6 | One stored group score, same value in every member subtotal, no duplicated or averaged CP6 |
| Roster | Missing/extra/duplicate students, membership changes, active member definition, snapshot preservation |
| Advisor auth | Identity resolution, no advisor profile, active assignment, ended assignment, reassignment and IDOR attempts |
| Department Head auth | Department-wide reads, only SUBMITTED approval, no unauthorized score editing |
| State machine | DRAFT updates, submit completeness, approved exact version, invalid transitions; rejection/reopen behavior only if later approved |
| Audit/versioning | Before/after snapshots, actor/timestamps, expectedVersion conflicts, atomic audit rollback |
| M08/M10 boundary | M08 remains unchanged; M08 Individual never enters current-cycle Individual component; other three marks retained |
| Finalization | Missing/unapproved/stale source blocks; approved source snapshot and sum are atomically persisted; total remains /100 |
| Idempotency | Re-ingestion leaves existing result/evaluation untouched; concurrent create conflict recovers safely |
| Legacy states | Existing DRAFT/FINALIZED untouched absent approved transition; PUBLISHED data immutable |
| Authorization/privacy | Other Advisor and all disallowed roles denied; students only own PUBLISHED result; audit/private comments not leaked |
| UI | Correct rubric labels/maxima, roster and CP6 sharing, save/submit/review/approve states, errors/conflicts, responsive theme |
| Migration | Additive schema, nullable legacy source, no data rewrite; migration verified only on isolated authorized test database |

## 5. Phase 1 work cannot begin until

- The mentor/Department Head approve CP scoring and student-visible criteria behavior.
- The academic-cycle selector and roster cut-off are unambiguous.
- Edit-after-submit, rejection, resubmission, advisor reassignment, and approved revision semantics have an explicit decision.
- Existing current-cycle DRAFT/FINALIZED records have a documented preservation/transition policy.
- The additive schema, migration, and deployment sequence receive separate authorization.

## 6. Stop point

This is a Phase 0 plan only. Do not begin schema changes, migration generation/application, source implementation, result-data transitions, or deployment until the user approves the Phase 1 implementation scope and unresolved decisions are closed.
