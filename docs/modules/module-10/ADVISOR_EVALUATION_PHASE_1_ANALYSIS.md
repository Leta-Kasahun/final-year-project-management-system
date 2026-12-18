# Module 10 Extension: Advisor Evaluation — Phase 1 Analysis

**Status:** Analysis only; no source, schema, migration, or database changes made.  
**Scope:** M10 Grade Calculation & Result Publication, its M02/M08/M07 dependencies, and the supplied six-criterion mentor-form summary.

## Executive recommendation

Treat the mentor form as a possible **new source/rubric for the existing Individual 20-mark component**, not as an additional 20 marks. CP1–CP5 total 17 marks and CP6 contributes 3, preserving the existing `30 + 30 + 20 + 20 = 100` structure. Do not combine the new 20 with M08's existing Individual 20, change M08, or silently overwrite any existing M10 result until the mentor/department confirms the source-of-truth and effective-cycle policy.

Model CP1–CP5 as scores for each student, and CP6 as one score for the team. If approved, derive each student's Individual mark as that student's CP1–CP5 sum plus the shared CP6 score, capped naturally at 20 by the criterion maxima. The phrase “Overall Performance of the Team” makes CP6 read as group-level, but the supplied summary does not explicitly say whether it is scored once and applied to every member, or how it contributes to each student's mark. Obtain that decision before implementation.

The original form document itself was not present in the workspace; this analysis uses the criterion names and maxima in the request. The CP6 interpretation is therefore a recommendation from its wording, not a confirmed form instruction.

## Existing architecture and workflow

### M10 data and lifecycle

- M10 is mounted at `/api/v1/results` from [`apps/api/src/app.ts`](../../../apps/api/src/app.ts) and uses a router/controller/service/repository design. The production repository is Prisma-backed; a mock repository is selected separately.
- M08 submissions are ingested idempotently as per-student `FinalResult` drafts. Ingestion requires a completed defense, a submitted M08 grade, complete valid components, consistent group/cycle/student identifiers, and an eligible actor. Existing result rows are not overwritten.
- Examiner Committee users are restricted to assigned defenses for result reads and edits. The draft Individual mark can be updated with optimistic version checking. Finalization checks the M08 source grade and defense state, recalculates the total on the server, and locks ordinary edits.
- Department Heads can monitor results, trigger department-wide ingestion, and publish finalized results singly or atomically in batches. Students can retrieve only their own published result.
- `ResultHistory` and `AuditLog` record M10 result creation, draft updates, finalization, and publication. The existing final-result model and history snapshots contain the four current components, not advisor criteria.

Relevant implementation: [`result.routes.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/routes/result.routes.ts), [`result-ingestion.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-ingestion.service.ts), [`result-individual-mark.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-individual-mark.service.ts), [`result-validation.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-validation.service.ts), [`result-finalization.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-finalization.service.ts), [`result-publication.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-publication.service.ts), and [`prisma-result.repository.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/repository/prisma-result.repository.ts).

### M02 group and advisor relationships

- `ProjectGroup` belongs to an `AcademicCycle`; `GroupMember` relates a group to an M02 `Student` profile and uses `leftAt: null` to identify active membership.
- `Advisor` is a profile linked to a `User`. `AdvisorAssignment` links an advisor profile to a group and retains assignment history with `endedAt`.
- M02 advisor assignment is Department Head-only. Its repository closes existing active assignments and creates a new assignment.
- M07 supervision already restricts an advisor to groups with a current assignment (`endedAt: null`) and resolves the advisor profile from the authenticated user. M10 does not currently have this advisor-scoped authorization/query behavior.

Relevant implementation: [`schema.prisma`](../../../apps/api/prisma/schema.prisma), [`advisor-assignment.repository.ts`](../../../apps/api/src/modules/academic-administration/repository/advisor-assignment.repository.ts), [`advisor-assignment.service.ts`](../../../apps/api/src/modules/academic-administration/services/advisor-assignment.service.ts), [`supervision-access.helper.ts`](../../../apps/api/src/modules/advisor-supervision/services/supervision-access.helper.ts), and [`advisor-query.repository.ts`](../../../apps/api/src/modules/advisor-supervision/repository/advisor-query.repository.ts).

### M08 contract and existing Individual mark

- M08 stores one `Grade` per student per defense and one `GradeComponent` per component. The component maxima are 30/30/20/20.
- `EXAMINER_COMMITTEE` users enter the four marks through the M08 draft-grade and submit-grade routes. Submitted M08 grades are locked against direct editing.
- The visible M08 route gate is role-only (`EXAMINER_COMMITTEE`); the reviewed service/repository path validates active group membership and submitted-state locking but does not visibly verify `DefenseRecord.examinerId === actor.id`. Confirm whether M08 assignment scope is enforced elsewhere before relying on it; M10's own read/edit scope is separately fail-closed to the assigned defense.
- M08 exports `individualMark` as part of `M08DefenseGradeInput`; M10 maps the `INDIVIDUAL` `GradeComponent` into `UpstreamGradingRecord.individualMark`, then copies it into `FinalResult.individualMark` on ingestion.
- M10 separately permits an assigned Examiner Committee user to edit `FinalResult.individualMark` while the M10 result remains a draft. Advisors cannot currently edit this mark in M08 or M10.

Evidence: [`defense.routes.ts`](../../../apps/api/src/modules/final-defense-grading/routes/defense.routes.ts), [`defense.schema.ts`](../../../apps/api/src/modules/final-defense-grading/schemas/defense.schema.ts), [`defense.types.ts`](../../../apps/api/src/modules/final-defense-grading/types/defense.types.ts), [`defense.mapper.ts`](../../../apps/api/src/modules/final-defense-grading/services/defense.mapper.ts), [`prisma-result.mapper.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/repository/prisma-result.mapper.ts), and [`result-individual-mark.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-individual-mark.service.ts).

### Existing advisor evaluations are not final marks

M07 has weekly `StudentEvaluation` records linked to a weekly report, student, group, advisor, and cycle. It captures feedback and an optional integer `rating`; ratings have no CP1–CP6 mapping or 20-mark total, are repeatable by reporting week, and are not read by M10. Reusing these rows would conflate weekly supervision with a final summative rubric. Keep them informational and separate unless the department explicitly decides otherwise.

Evidence: [`20261212143750_add_advisor_supervision/migration.sql`](../../../apps/api/prisma/migrations/20261212143750_add_advisor_supervision/migration.sql), [`supervision.schema.ts`](../../../apps/api/src/modules/advisor-supervision/schemas/supervision.schema.ts), and [`weekly-report.repository.ts`](../../../apps/api/src/modules/advisor-supervision/repository/weekly-report.repository.ts).

## Mentor requirement versus current implementation

| Area | Mentor form summary | Current M10 |
| --- | --- | --- |
| Documentation | Not part of advisor form | 30 marks; imported from M08 |
| Implementation | Not part of advisor form | 30 marks; imported from M08 |
| Proposal | Not part of advisor form | 20 marks; imported from M08 |
| Individual | CP1–CP6, total 20 | Existing 20 marks from M08 `INDIVIDUAL`, editable by assigned examiner while M10 result is DRAFT |
| Criterion detail | CP1 3, CP2 3, CP3 4, CP4 4, CP5 3, CP6 3 | No CP-level persistence, validation, display, or audit |
| Evaluator | Mentor/advisor implied | M08 examiner currently enters Individual; M10 examiner may revise draft |
| Group criterion | CP6 wording is team-wide | M10 result rows are per student; no team evaluation in M10 |
| Final total | Form's six criteria total 20 | Server calculates four components, total 100 |

### CP6 classification

**Recommended classification: group-level**, because “Overall Performance of the Team” describes the team rather than an individual. CP1–CP5 read as individual measures. The form summary alone does not clarify whether:

1. the advisor scores CP6 once for the group and the same 0–3 score contributes to every member's Individual component; or
2. the advisor assigns an ostensibly team-wide CP6 score separately to each member.

The first is more consistent with the criterion wording and avoids duplicate team scoring, but it changes how a shared score affects each student. Confirm it with the mentor before persisting or publishing it.

## Missing functionality

### Backend

- No M10 advisor-evaluation schema, DTO, repository, routes, controller/service, or assigned-advisor authorization.
- No storage for CP1–CP6, evaluation lifecycle/version, submitting advisor, or rubric-level audit snapshots.
- No final-grade integration that resolves an approved advisor evaluation for each student or blocks M10 finalization when required advisor marks are missing/unsubmitted.
- No rule deciding whether M08 Individual is retained, replaced, or compared against the advisor score. Current M10 edit endpoint would also conflict with advisor ownership if left active for the same cohort.
- No M10 response contract for displaying CP-level breakdown to Department Heads or students.

### Frontend

- M10 has examiner, Department Head, and student result pages; it has no advisor evaluation page or advisor route/navigation entry.
- Existing result UI shows only Documentation, Implementation, Proposal, Individual, and Total. The Individual editor is available to Examiner Committee users for DRAFT results.
- No advisor form for entering scores per student and a group CP6 score, no advisor assignment/group chooser for final evaluations, and no criterion validation/readiness or submission view.
- The published student result view exposes the Individual subtotal, not its CP breakdown.

Relevant frontend: [`ResultManagementWorkspace.tsx`](../../../apps/web/src/features/grade-calculation-result-publication/components/ResultManagementWorkspace.tsx), [`IndividualMarkDialog.tsx`](../../../apps/web/src/features/grade-calculation-result-publication/components/IndividualMarkDialog.tsx), [`GradeBreakdown.tsx`](../../../apps/web/src/features/grade-calculation-result-publication/components/GradeBreakdown.tsx), [`StudentResultsWorkspace.tsx`](../../../apps/web/src/features/grade-calculation-result-publication/components/StudentResultsWorkspace.tsx), [`navigation.ts`](../../../apps/web/src/constants/navigation.ts), and [`routes.ts`](../../../apps/web/src/constants/routes.ts).

## Proposed database design

Add separate M10-owned evaluation persistence; do not extend M08 `Grade`/`GradeComponent` or repurpose M07 weekly `StudentEvaluation`.

1. **`AdvisorFinalEvaluation` header**
   - UUID primary key; `groupId`, `academicCycleId`, and `advisorId` foreign keys.
   - Status (`DRAFT`, `SUBMITTED`), optimistic `version`, `rubricVersion`, `cp6Mark` (decimal 0–3), creator/updater/submitting actor IDs, timestamps, and submitted timestamp.
   - Enforce group/cycle consistency at the service/repository boundary and capture the advisor assignment identity active at creation/submission. Define uniqueness/revision behavior only after approval (one per group/cycle is a reasonable initial policy, not yet confirmed).
2. **`AdvisorFinalEvaluationStudent`**
   - Foreign keys to evaluation and M02 `Student`; scores `cp1Mark` 0–3, `cp2Mark` 0–3, `cp3Mark` 0–4, `cp4Mark` 0–4, `cp5Mark` 0–3.
   - Unique `[evaluationId, studentId]`; store no editable derived total. Derive student Individual mark as CP1–CP5 plus the approved shared CP6 score.
   - Decide and snapshot the eligible student roster so group membership changes do not silently change which M08/M10 students need evaluation.
3. **`AdvisorFinalEvaluationHistory` (or an equivalent append-only audit record)**
   - Evaluation ID, actor ID, action, version, before/after JSON snapshots, timestamp, and optional reason. Persist a submitted snapshot so later edits or corrections cannot erase the advisor's decision.
4. **M10 source linkage**
   - If adopted, add nullable `advisorEvaluationId` and source evaluation version to `FinalResult` (or an equivalent immutable source snapshot). Preserve `individualMark` as the existing numeric contract and as the finalized/published subtotal.
   - Include CP1–CP6 in appropriately versioned history/API projections. Do not expose private comments or internal audit data through the student `/me` endpoint.

All score fields should align with the existing M08/M10 `Decimal(5,2)` precision unless the mentor confirms integer-only scoring. This is a proposal, not authorization to change the schema.

## Proposed API endpoints

Use the existing `/api/v1/results` base path and strict request validation. Keep evaluation endpoints distinct from the M08 contract and place static routes before `/:resultId`.

| Method and path | Purpose | Proposed access |
| --- | --- | --- |
| `GET /api/v1/results/advisor-evaluations` | List the caller's currently assigned groups/evaluations; Department Head may filter/monitor department scope | Advisor assigned groups; Department Head read-only |
| `GET /api/v1/results/advisor-evaluations/:groupId` | Read one group's evaluation and eligible student roster | Assigned Advisor; Department Head read-only |
| `PUT /api/v1/results/advisor-evaluations/:groupId` | Create/update a DRAFT with `expectedVersion`, one row per eligible student (CP1–CP5), and one group CP6 value | Currently assigned Advisor only |
| `POST /api/v1/results/advisor-evaluations/:groupId/submit` | Validate complete roster/score ranges and lock a versioned evaluation | Currently assigned Advisor only |

When and only when this becomes the approved Individual-mark source:

- Existing `POST /:resultId/validate` should report missing, unsubmitted, stale, or mismatched advisor evaluation as a blocking reason.
- Existing finalization should read the submitted evaluation in the same transaction, derive/verify Individual marks, snapshot the source version, then calculate the unchanged 100-point total.
- The existing examiner `PATCH /:resultId/individual-mark` should reject changes for cohorts using advisor-owned Individual marks; do not accept both sources as if they were additive.
- Student and Department Head read responses should expose the agreed CP breakdown without exposing evaluation audit internals.

The endpoint shape, placement, and correction/reopen workflow require approval; these are proposals, not existing contracts.

## Authorization matrix (proposed)

| Operation | Advisor | Department Head | Examiner Committee | Student | Super Admin / Proposal Committee |
| --- | --- | --- | --- | --- | --- |
| List evaluation groups | Own currently assigned groups only | Department-wide read-only | No | No | No |
| Read evaluation details | Own currently assigned group only | Department-wide read-only | No | No | No |
| Create/update DRAFT | Own currently assigned group only | No | No | No | No |
| Submit evaluation | Own currently assigned group only | No | No | No | No |
| View published CP details | No unless separately approved | Department scope | No unless separately approved | Own PUBLISHED result only | No |
| Change M10 final result | No | Publish/monitor as currently allowed | Existing assigned-defense policy only, subject to advisor-source lock | No | No |

Every Advisor operation must resolve `req.user.id` to `Advisor.id` server-side and verify the group's active `AdvisorAssignment` (`endedAt IS NULL`) and eligible roster. Never accept `advisorId`, student user ID, or group ownership as trusted request authority. Preserve the existing exclusion of Super Admin from academic grading and the student's own-published-results-only boundary.

## Individual 20-mark integration

1. Keep the four official M10 components and maxima unchanged. The new evaluation is the proposed rubric for the already-present Individual 20, not a fifth component.
2. Preserve M08's existing submitted Individual value as historical input. Do not sum it with the advisor subtotal. Do not overwrite existing DRAFT, FINALIZED, or PUBLISHED results during rollout.
3. After approval, choose a clear effective boundary (for example, new academic cycles only). For eligible results, source Individual from a complete, submitted advisor evaluation and record its evaluation ID/version.
4. Keep M10's authoritative total calculation: `documentation + implementation + proposal + individual`. Do not calculate from client-submitted totals.
5. Finalization must use a consistent snapshot of the evaluation and its source version. Any score correction after submission must follow an approved reopen/revision process and create history; published results remain immutable except through an approved appeals process.
6. If the mentor/department wants M08 examiners to retain authority over Individual, the advisor evaluation must remain informational and must not affect M10 totals. This is a distinct valid option; get a decision rather than permitting competing writers.

## Existing tests to update and new tests

### Existing tests to update when behavior/contracts change

- Grade/policy and calculation fixtures: [`grade-calculation.service.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/grade-calculation.service.test.ts), [`result-finalization.service.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-finalization.service.test.ts), and frontend [`result-behavior.test.ts`](../../../apps/web/src/features/grade-calculation-result-publication/utils/result-behavior.test.ts).
- Ingestion and end-to-end M08-to-M10 contract: [`result-ingestion.service.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-ingestion.service.test.ts), [`prisma-ingestion.integration.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/prisma-ingestion.integration.test.ts), and [`prisma-acceptance.e2e.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/prisma-acceptance.e2e.test.ts). Preserve assertions that ingestion does not overwrite existing result rows.
- Prisma result persistence, versioning, history, and finalization: [`prisma-result.integration.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/prisma-result.integration.test.ts).
- Existing API security and published-result shapes: [`result-api-security.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/result-api-security.test.ts) and [`prisma-student-access.integration.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/prisma-student-access.integration.test.ts).
- Frontend result contracts and displays: [`result.service.test.ts`](../../../apps/web/src/features/grade-calculation-result-publication/services/result.service.test.ts) and [`result-ui.test.ts`](../../../apps/web/src/features/grade-calculation-result-publication/components/result-ui.test.ts).
- No M02 or M08 test/source change is proposed under the current restriction. Continue running existing M08 contract tests as regression coverage.

### New focused tests

- Score schema/service: every criterion accepts 0 and its maximum, rejects below/above maximum, null, non-finite, and malformed values; sums CP1–CP6 to exactly 20 at maxima; rejects missing/duplicate/foreign students and incomplete eligible rosters.
- CP6 semantics: one stored group score is applied consistently to each eligible student only if mentor approval chooses that behavior; otherwise enforce the approved alternative.
- Authorization/IDOR: advisor profile resolution; assigned group access; ended/reassigned group denied; forged advisor/student IDs ignored; Head read-only; examiner/student/Super Admin/proposal committee denied from advisor writes.
- Lifecycle/concurrency: DRAFT save, incomplete submission rejection, expected-version conflict, submitted lock, audit snapshots, concurrent writes, and approved correction/reopen flow.
- M10 integration: advisor source missing/unsubmitted/stale blocks finalization; valid advisor source creates the expected per-student Individual subtotal and the same 100-mark total; existing M08-only results remain valid for the approved legacy/effective-cycle policy; no double counting or mutation of FINALIZED/PUBLISHED rows.
- API/UI: endpoint role gates and strict payloads; advisor group selection, score caps, missing members, submit confirmation, read-only Department Head view, and student published breakdown/legacy display.
- Migration/Prisma acceptance: new foreign keys, unique constraints, indexes, legacy rows with null advisor source, and rollback-free forward migration behavior. Do not run any migration until explicitly authorized.

## Backward compatibility and migration risks

1. **Double counting / total above policy:** Adding another 20 would make a 120-point structure. The extension must map to the existing Individual slot if it affects final marks.
2. **Conflicting authorities:** M08 examiner score, M10 examiner draft edit, and advisor score can disagree. A policy and source-of-truth boundary is required before enabling a new writer.
3. **Legacy data:** Existing M10 results can already contain M08 Individual values in any lifecycle state. Historical and already published results must not be reinterpreted, recomputed, or overwritten.
4. **Effective date:** Decide whether the rubric applies by academic cycle, defense date, evaluation date, or another versioned cutoff. Avoid nullable-field defaults that accidentally make old records appear compliant.
5. **Roster drift:** M02 group membership and advisor assignment can change. Determine which roster (active at evaluation, defense, or another cut-off) is authoritative and snapshot it.
6. **Shared CP6 semantics:** A group-level score may affect every student's individual total; this has fairness and downstream-reporting implications. Confirm before implementation.
7. **Precision:** M08/M10 support decimal scores to two places. Integer-only form bands or a different rounding rule require explicit policy and consistent validation.
8. **Uniqueness/revision:** One evaluation per group/cycle is a proposed rule; reassignment, replacement advisor, resubmission, and authorized corrections may need versioned revisions rather than overwrites.
9. **Concurrency:** Evaluation submission and M10 finalization must bind to the same committed evaluation version. Otherwise the published result can diverge from the advisor's submitted marks.
10. **API/DTO changes:** Student published results currently return the four components only. Adding CP fields must be additive, exclude internal IDs/audit data, and maintain old API consumers.
11. **Migration:** Use a new forward-only migration and nullable linkage for legacy `FinalResult` rows. Never rewrite the already-applied M10 migration or backfill legacy marks without a separate approved data policy.
12. **Documentation drift:** Several M10 design/security documents still describe publication as blocked or Department Head ingestion as pending, while current routes/services allow Department Head ingestion and Department Head publication. Reconcile documentation against the code before treating old policy text as current.

## Questions requiring mentor/department approval

1. Is this six-criterion form the authoritative replacement rubric for the existing Individual 20 marks, or is it advisory/informational only?
2. Is CP6 scored once per group? If yes, does the same score count toward every member's Individual subtotal?
3. Are CP1–CP5 individually scored for each group member? What rubric anchors/descriptor define each mark, beyond the maxima?
4. Are fractional marks allowed? If so, what precision and rounding rule apply to criterion and 20-mark totals?
5. What is the effective date/cycle, and how should existing M08 Individual marks, M10 drafts, finalized results, and published results be treated?
6. What student roster is evaluated: group members at assignment, evaluation, defense, or M08 grade submission? How should withdrawn/transferred members be handled?
7. Who may submit, view, return, reopen, or correct an evaluation? Can Department Heads edit, or only view?
8. Does an advisor change during a cycle permit the new advisor to submit/revise the evaluation? Must the previous assignment's evaluation be retained?
9. Should students see each criterion score, CP6 group score, advisor identity/comments, and/or only the Individual subtotal?
10. Is submission mandatory before M10 finalization, or may the existing M08 Individual workflow remain a permitted fallback?
11. Are appeals/revisions expected to cover advisor criteria? If so, who authorizes and how are original submitted/published versions preserved?

## Recommended implementation phases and exact file plan

No phase below should begin until its policy blockers are resolved. Preserve current M08 and M02 ownership and leave their files untouched.

| Phase | Scope | Existing files expected to change | New files expected |
| --- | --- | --- | --- |
| 0. Policy and contract approval | Agree source, CP6, roster, precision, authority, effective cycle, visibility, and corrections. | [`REQUIREMENTS.md`](REQUIREMENTS.md), [`BUSINESS_RULES.md`](BUSINESS_RULES.md), [`API_DESIGN.md`](API_DESIGN.md), [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md), [`SECURITY.md`](SECURITY.md), [`TEST_PLAN.md`](TEST_PLAN.md), and [`PHASE_5_PART_2_POLICY_DECISION_REGISTER.md`](PHASE_5_PART_2_POLICY_DECISION_REGISTER.md). | None. |
| 1. Additive persistence | Add evaluation, per-student scores, snapshots/history, indexes/FKs, and nullable M10 source linkage. | [`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma). | `apps/api/prisma/migrations/<timestamp>_add_advisor_final_evaluations/migration.sql`; regenerate Prisma client using repository tooling. |
| 2. Advisor evaluation backend | Implement validation, active-assignment scoping, transactional save/submit, history, and read DTOs. | [`result.routes.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/routes/result.routes.ts), [`result.controller.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/controllers/result.controller.ts), [`result-request.schema.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/schemas/result-request.schema.ts), [`result-authorization.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-authorization.ts), [`result.repository.interface.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/repository/result.repository.interface.ts), `controllers/index.ts`, `routes/index.ts`, `schemas/index.ts`, `services/index.ts`, `types/index.ts`, and the M10 `index.ts`. | `schemas/advisor-evaluation.schema.ts`; `types/advisor-evaluation.types.ts`; `services/advisor-evaluation.service.ts`; `repository/advisor-evaluation.repository.ts` (or a bounded M10 repository implementation); focused service/API tests. |
| 3. M10 source and lifecycle integration | Resolve approved advisor source/version, block incomplete or stale evaluations, prevent competing Individual edits, preserve old result behavior, expose safe breakdowns. | [`grading.constants.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/constants/grading.constants.ts), [`grade-calculation.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/grade-calculation.service.ts), [`result-ingestion.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-ingestion.service.ts), [`result-individual-mark.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-individual-mark.service.ts), [`result-validation.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-validation.service.ts), [`result-finalization.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-finalization.service.ts), [`result-query.service.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-query.service.ts), [`result.schema.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/schemas/result.schema.ts), [`result.types.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/types/result.types.ts), [`prisma-result.mapper.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/repository/prisma-result.mapper.ts), [`prisma-result.repository.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/repository/prisma-result.repository.ts), plus mock repository/fixtures. | New DTO/source snapshot type if not covered in Phase 2. |
| 4. Advisor and result UI | Add advisor form and assigned-group workflow; add approved CP detail to Department Head/student displays; keep legacy Individual behavior clear. | [`endpoints.ts`](../../../apps/web/src/constants/endpoints.ts), [`routes.ts`](../../../apps/web/src/constants/routes.ts), [`navigation.ts`](../../../apps/web/src/constants/navigation.ts), [`grading.constants.ts`](../../../apps/web/src/features/grade-calculation-result-publication/constants/grading.constants.ts), [`grading.types.ts`](../../../apps/web/src/features/grade-calculation-result-publication/types/grading.types.ts), [`result.types.ts`](../../../apps/web/src/features/grade-calculation-result-publication/types/result.types.ts), [`result.schema.ts`](../../../apps/web/src/features/grade-calculation-result-publication/schemas/result.schema.ts), [`result.service.ts`](../../../apps/web/src/features/grade-calculation-result-publication/services/result.service.ts), [`use-result-mutations.ts`](../../../apps/web/src/features/grade-calculation-result-publication/hooks/use-result-mutations.ts), [`result-permissions.ts`](../../../apps/web/src/features/grade-calculation-result-publication/utils/result-permissions.ts), [`GradeBreakdown.tsx`](../../../apps/web/src/features/grade-calculation-result-publication/components/GradeBreakdown.tsx), [`ResultDetails.tsx`](../../../apps/web/src/features/grade-calculation-result-publication/components/ResultDetails.tsx), [`ResultHistory.tsx`](../../../apps/web/src/features/grade-calculation-result-publication/components/ResultHistory.tsx), and [`StudentResultsWorkspace.tsx`](../../../apps/web/src/features/grade-calculation-result-publication/components/StudentResultsWorkspace.tsx). | `apps/web/src/app/(dashboard)/dashboard/advisor/evaluations/page.tsx`; focused M10 evaluation components, hooks, types/schema, and evaluation service (or reuse a shared feature subfolder if agreed). |
| 5. Compatibility verification and final docs | Verify existing 30/30/20/20 paths and all role boundaries; update specs, migration notes, and test evidence. | [`grade-calculation.service.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/grade-calculation.service.test.ts), [`result-ingestion.service.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-ingestion.service.test.ts), [`result-finalization.service.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/services/result-finalization.service.test.ts), [`prisma-ingestion.integration.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/prisma-ingestion.integration.test.ts), [`prisma-result.integration.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/prisma-result.integration.test.ts), [`prisma-acceptance.e2e.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/prisma-acceptance.e2e.test.ts), [`result-api-security.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/result-api-security.test.ts), [`prisma-student-access.integration.test.ts`](../../../apps/api/src/modules/grade-calculation-result-publication/tests/prisma-student-access.integration.test.ts), [`result-behavior.test.ts`](../../../apps/web/src/features/grade-calculation-result-publication/utils/result-behavior.test.ts), [`result.service.test.ts`](../../../apps/web/src/features/grade-calculation-result-publication/services/result.service.test.ts), and [`result-ui.test.ts`](../../../apps/web/src/features/grade-calculation-result-publication/components/result-ui.test.ts). | New focused advisor evaluation service/API/integration/UI tests; update M10 design docs listed in Phase 0 with the approved decision and verification result. |

### Explicitly out of scope

Do not modify M02 academic administration or M08 defense grading, including `apps/api/src/modules/academic-administration/**`, `apps/api/src/modules/final-defense-grading/**`, their existing migrations/contracts, or their UI. M10 should consume the existing M02 advisor assignment and M08 grading data through its own repository boundary. No migration or database operation is authorized by this analysis.
