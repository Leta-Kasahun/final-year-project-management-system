# Module 10 — Phase 5.2: Policy Decision Register and Governance Alignment

**Document ID:** `M10-P5-002`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Branch:** `feature/grade-calculation-result-publication`  
**Governance Rule:** Silence is **never** treated as approval. Unresolved policies remain `PENDING` and dependent changes remain `BLOCKED`.

---

## 1. Critical Blocking Policy Decisions

### `UD-M10-06` — Result Finalization Authority
- **Question:** Who is authorized to finalize a `DRAFT` result (`EXAMINER_COMMITTEE` only, `DEPARTMENT_HEAD` only, or dual-stage)?
- **Current Behavior (Verified):** Backend [`result.routes.ts`](file:///home/hab/Documents/projects/final%20project/final-year-project-management-system/apps/api/src/modules/grade-calculation-result-publication/routes/result.routes.ts#L80-L88) and [`assertCanFinalizeOrEdit`](file:///home/hab/Documents/projects/final%20project/final-year-project-management-system/apps/api/src/modules/grade-calculation-result-publication/services/result-authorization.ts#L67-L91) restrict `POST /api/v1/results/:resultId/finalize` and `PATCH /individual-mark` to assigned `EXAMINER_COMMITTEE` users and explicitly deny `SUPER_ADMIN` and `DEPARTMENT_HEAD`. UI `canFinalizeResult` mirrors this.
- **Affected Components:** M10 routes (`/finalize`, `/individual-mark`), `result-authorization.ts`, `FinalizeResultDialog.tsx`, `result-permissions.ts`, M10 API/security docs.
- **Business Implications:** Determines separation of duties between defense examiners who assign marks and the Department Head who oversees official academic sign-off.
- **Security Implications:** Improper breadth risks unauthorized grade locking; changing roles without approval breaks RBAC traceability.
- **Data-Integrity Implications:** Locks `documentationMark`, `implementationMark`, `proposalMark`, `individualMark`, and `totalMark`, transitioning `DRAFT -> FINALIZED`.
- **Recommended Option *(Recommendation Only — Not Approved)*:** Keep assigned `EXAMINER_COMMITTEE` finalization (locking submitted defense scores), followed by `DEPARTMENT_HEAD` publication approval under `UD-M10-07`.
- **Alternative Options:** (1) `DEPARTMENT_HEAD`-only finalization; (2) Either assigned `EXAMINER_COMMITTEE` or `DEPARTMENT_HEAD`.
- **Decision Owner:** Department Head & Academic Administration.
- **Approval Evidence:** None (`TO CONFIRM` in `BUSINESS_RULES.md`, `REQUIREMENTS.md`, `SECURITY.md`).
- **Status:** `PENDING`
- **Implementation Consequences:** Production role confirmation remains `BLOCKED`; no role widening applied.

---

### `UD-M10-07` — Result Publication Authority & Approval Workflow
- **Question:** Who is authorized to publish results (`FINALIZED -> PUBLISHED`), and is secondary approval required before publication?
- **Current Behavior (Verified):** `POST /api/v1/results/:resultId/publish` is deliberately omitted from [`result.routes.ts`](file:///home/hab/Documents/projects/final%20project/final-year-project-management-system/apps/api/src/modules/grade-calculation-result-publication/routes/result.routes.ts); requests return `404`. Database `ResultStatus.PUBLISHED`, `publishedById`, `publishedAt`, and `GET /api/v1/results/me` exist for reading published records.
- **Affected Components:** Missing `POST /api/v1/results/:resultId/publish` (and optional batch publish endpoint), `result-authorization.ts`, `ResultDetails.tsx` / publish UI dialog, `ResultHistoryAction.PUBLISHED`, M11 notification trigger, M09 appeal eligibility gate.
- **Business Implications:** Controls when official grades are released to students and downstream academic appeals (M09).
- **Security Implications:** Premature or unauthorized publication exposes unvetted/disputed marks to students and cannot be undone silently.
- **Data-Integrity Implications:** Sets `status = PUBLISHED`, `publishedById`, `publishedAt`, and unlocks `GET /api/v1/results/me` visibility.
- **Recommended Option *(Recommendation Only — Not Approved)*:** Restrict `POST /api/v1/results/:resultId/publish` exclusively to `DEPARTMENT_HEAD` requiring prior `FINALIZED` status (`result.status === FINALIZED`, optimistic `expectedVersion`).
- **Alternative Options:** (1) Dual confirmation (Examiner finalizes, Department Head approves & publishes); (2) Assigned Examiner publishes directly.
- **Decision Owner:** Department Head.
- **Approval Evidence:** None (`TO CONFIRM` across all M10 design specs).
- **Status:** `PENDING`
- **Implementation Consequences:** **Phase 5.4 Publication Workflow is BLOCKED.**

---

### `UD-M10-13` — Active Academic Cycle Selection & Ordering
- **Question:** How is the default/active `AcademicCycle` identified and ordered when M02 `AcademicCycle` has only `startDate` and `endDate` (and no `isActive` column)?
- **Current Behavior (Verified):** M02 `AcademicCycle` in `schema.prisma` contains `{ id, name, startDate, endDate, createdAt, updatedAt }` with no `isActive` boolean. M10 API (`GET /api/v1/results`) requires explicit `academicCycleId` when filtering and does not guess an active cycle (`listResults` filters only when provided; `FinalResult` enforces `@@unique([studentProfileId, academicCycleId])`).
- **Affected Components:** M02 `academic-administration`, M10 cycle filter dropdown/defaults, future cycle-level batch publish or reporting views (M12).
- **Business Implications:** Determines default dashboard view and how overlapping or extended academic cycles are resolved.
- **Security Implications:** Minimal directly, though wrong default cycle filters could hide unfinalized records or misroute cycle batch operations.
- **Data-Integrity Implications:** Affects whether overlapping cycles could confuse student cycle uniqueness.
- **Recommended Option *(Recommendation Only — Not Approved)*:** Derive active cycle deterministically (`startDate <= now <= endDate`, ordered `startDate desc`), or ask M02 owner to confirm an explicit `isActive` or current-cycle helper contract while keeping explicit `academicCycleId` filters supported.
- **Alternative Options:** Add `isActive` in M02 migration (requires M02 approval); or keep `startDate desc` most-recent-started ordering.
- **Decision Owner:** Department Head & M02 Owner (Kalkidan Tamene).
- **Approval Evidence:** None.
- **Status:** `PENDING`
- **Implementation Consequences:** Automatic default cycle selection & cycle-level batch publish remain `BLOCKED`; explicit `academicCycleId` filtering works safely.

---

### `UD-M10-15` — Authoritative Examiner Assignment Source
- **Question:** Is M10 examiner assignment strictly `DefenseRecord.examinerId`, strictly `Grade.examinerId`, or either (`DefenseRecord.examinerId || Grade.examinerId`)?
- **Current Behavior (Verified):** [`PrismaResultRepository.isExaminerAssigned`](file:///home/hab/Documents/projects/final%20project/final-year-project-management-system/apps/api/src/modules/grade-calculation-result-publication/repository/prisma-result.repository.ts#L277-L287) fails closed requiring `DefenseRecord.examinerId === examinerUserId`. If `DefenseRecord.examinerId` is `null` or reassigned in M08 after an earlier examiner saved a grade (`Grade.examinerId`), M10 denies access. `getExaminerAssignmentScope` already inspects both fields for diagnostic clarity.
- **Affected Components:** `PrismaResultRepository.isExaminerAssigned`, `listResults`, `listUpstreamGradingRecords`, M08 `DefenseRecord` reassignment semantics.
- **Business Implications:** Affects handoff when an examiner is replaced mid-defense or unassigned before M10 ingestion/finalization.
- **Security Implications:** Allowing stale `Grade.examinerId` without confirming reassignment could grant a removed examiner ongoing access to finalize/view results.
- **Data-Integrity Implications:** Determines who can ingest, edit, and finalize defense grades after M08 reassignment.
- **Recommended Option *(Recommendation Only — Not Approved)*:** Retain fail-closed `DefenseRecord.examinerId` as the sole authoritative assignment, treating `Grade.examinerId` as historical attribution only.
- **Alternative Options:** Allow `DefenseRecord.examinerId === userId || (DefenseRecord.examinerId === null && Grade.examinerId === userId)`.
- **Decision Owner:** Department Head & M08 Owner (Habtamu Shewamene).
- **Approval Evidence:** None.
- **Status:** `PENDING`
- **Implementation Consequences:** Fallback to `Grade.examinerId` remains `BLOCKED`; current fail-closed rule protects against unauthorized access.

---

### `UD-M10-16` — M08-to-M10 Ingestion Trigger Authority
- **Question:** Who/what may trigger M08-to-M10 ingestion: assigned `EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`, or an automatic M08 defense-completion event?
- **Current Behavior (Verified):** Manual endpoint `POST /api/v1/results/ingest` is restricted to `EXAMINER_COMMITTEE` (`assertCanIngestResults`) for defenses assigned to `req.user.id`. `DEPARTMENT_HEAD` receives `403`, and M08 does not automatically invoke M10 upon completion.
- **Affected Components:** `result.routes.ts` (`/ingest`), `result-authorization.ts`, `result-ingestion.service.ts`, `ResultIngestionPanel.tsx`, M08 `defense-mutation.repository.ts` (if event-driven).
- **Business Implications:** Determines operational workflow between M08 defense sign-off and M10 draft review.
- **Security Implications:** Widening to `DEPARTMENT_HEAD` or M08 internal triggers must preserve actor auditability (`actorId` in `ResultHistory` and `AuditLog`) and fail-closed validation.
- **Data-Integrity Implications:** Idempotent ingestion (`gradeId @unique`, `P2002` safe recovery) already protects data consistency regardless of trigger source.
- **Recommended Option *(Recommendation Only — Not Approved)*:** Allow manual `EXAMINER_COMMITTEE` (assigned) plus `DEPARTMENT_HEAD` override ingestion, or synchronous M08 post-commit hook once approved with M08 owner.
- **Alternative Options:** Assigned `EXAMINER_COMMITTEE` manual trigger only (current implementation); M08 event-driven background ingestion only.
- **Decision Owner:** Department Head & M08/M10 Owners.
- **Approval Evidence:** None.
- **Status:** `PENDING`
- **Implementation Consequences:** `DEPARTMENT_HEAD` ingestion & M08 automatic triggers remain `BLOCKED`; current manual examiner trigger remains operational.

---

## 2. Additional Policy Register (`UD-M10-01`–`12`, `14`, and Phase 5 Open Questions)

> **Canonical ID Note:** Canonical Module 10 decision IDs in `REQUIREMENTS.md`, `SECURITY.md`, `PHASE_4_PART_1.md`, and `INTEGRATION_CONTRACT.md` span `UD-M10-01` through `UD-M10-16` (not silently renumbered). Additional Phase 5 governance questions arising from cross-module/release readiness are tracked below under explicit unnumbered `Phase 5` entries (`FR-M10-17` notifications and departmental acceptance/deployment sign-off).

| ID | Question | Current Behavior (Verified) | Affected Area | Recommended Option *(Unapproved)* | Owner | Evidence | Status | Consequences |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `UD-M10-01` & Individual Entry | Is Individual (`0..20`) entered separately per student, and are Doc/Impl/Prop group-shared? | M08 stores per-student `Grade` + 4 `GradeComponent` rows; M10 stores per-student `FinalResult` & allows `DRAFT` `individualMark` edit | M08 `Grade`, M10 `FinalResult`, `IndividualMarkDialog` | M08 submits initial 4 marks per student; confirm whether M10 individual edit stays | Dept Head & M08 | M08 schema + PDF Appendix A (`UD-M10-01` policy remains unconfirmed) | `PENDING` | No M08/M10 schema change without approval |
| `UD-M10-02` & Individual Source | What is the authoritative source & rubric for Individual (`20` marks)? | Examiner assigns `INDIVIDUAL` in M08; M10 allows `EXAMINER_COMMITTEE` `DRAFT` update (`0..20`) | UI rubric labels, `result-individual-mark.service.ts` | Authoritative source = defense examiner committee assessment; keep advisor input non-binding | Dept Head / M08 | None | `PENDING` | Cannot add advisor score override (`UD-M10-03`) |
| `UD-M10-03` | Do M07 weekly advisor reports affect final grades? | **No.** M10 uses strictly `30 + 30 + 20 + 20 = 100` (`grade-calculation.service.ts`); M07 not read | `grade-calculation.service.ts`, M07 | Keep weekly reports purely supervisory (do not alter `30/30/20/20`) | Dept Head / M07 | None | `PENDING` | Forbidden from blending M07 scores without formal rule change |
| `UD-M10-04` | Does M08 or M10 permanently own `individualMark` entry? | M08 collects initial `individualMark`; M10 also exposes provisional `PATCH /:id/individual-mark` on `DRAFT` | `result-individual-mark.service.ts`, `IndividualMarkDialog.tsx` | Keep M08 primary entry + M10 `DRAFT` adjustment before finalization, or freeze M10 as read-only post-submit | M08 & M10 Devs / Dept Head | None | `PENDING` | Provisional endpoint left gated; do not expand to other 3 components |
| `UD-M10-05` | Are decimals permitted (`27.5`) and what precision applies? | DB uses `Decimal(5,2)`; `grade-calculation.service.ts` & frontend Zod allow finite decimals cleanly (`toFixed(6)`) | Zod schemas, Prisma `Decimal(5,2)` | Allow up to 2 decimal places (`0.01` step, matching `Decimal(5,2)`) | Dept Head | None | `PENDING` | Currently safe with `Decimal(5,2)`; integer-only restriction `PENDING` |
| `UD-M10-08` | Multiple examiners averaged vs single assigned examiner consensus? | M08 assigns 1 `examinerId` per `DefenseRecord`; M10 ingests 1 consensus `Grade` per student per defense | M08 `DefenseRecord`, M10 ingestion | Retain single assigned examiner / consensus record per defense (`1:N` `Defense -> Grade`) | Dept Head / M08 | M08 schema (`DefenseRecord.examinerId`) | `PENDING` | Multi-examiner averaging is `BLOCKED` / out of scope |
| `UD-M10-09` | Granularity of publication (per student, per group, or batch per cycle)? | Publication withheld; data model supports per-`FinalResult` (`status`, `publishedAt`) | Future `/publish` API & UI | Publish per group/defense or selected finalized results by `DEPARTMENT_HEAD` | Dept Head | None | `PENDING` | Blocked under `UD-M10-07` |
| `UD-M10-10` & Appeals Governance | Who can initiate/approve appeals, what deadline/scope apply, can components vs only final mark change, and how are corrected results reviewed/finalized/republished? | DB includes `resultVersion` & `ResultHistoryAction.APPEAL_REVISED`; M09 module does not exist; no `/appeal-revision` endpoint exists | M09 (missing), `FinalResult.resultVersion`, `ResultHistory` | Initiator: `STUDENT` within fixed post-publication window; Reviewer/Approver: `DEPARTMENT_HEAD`/Appeals Committee; revise specific component(s), recompute `totalMark` server-side, preserve prior `FinalResult`/`ResultHistory` snapshot, increment `resultVersion`, re-review & republish | Dept Head / M09 Owner | `BR-18` (preserve original history in PDF), concrete rules `None` | `PENDING` | **All M09 appeal & republication endpoints BLOCKED** |
| `UD-M10-11` | Effect of post-defense M02 group membership changes? | `FinalResult` snapshots `groupId`, `studentProfileId`, `studentUserId` from `Grade` at defense time | M02 `GroupMember`, M10 ingestion | Preserve point-in-time snapshot per defense `Grade` | Dept Head / M02 | None | `PENDING` | Current point-in-time snapshot is safe |
| `UD-M10-12` | Passing threshold, letter grades (`A–F`), or rounding rules? | Not computed; M10 computes and returns numeric `totalMark` (`0..100`) only | `grade-calculation.service.ts`, `StudentResultsWorkspace.tsx`, M12 | Defer grading scale (`A–F`) until official registrar scale is provided | Dept Head | None | `PENDING` | Letter grades omitted (never invented) |
| `UD-M10-14` | M08 `M08DefenseGradeInput` extension vs direct M10 Prisma read? | M10 `PrismaResultRepository` reads M08/M02/M01 Prisma relations directly (`upstreamGradeInclude`) without modifying M08 | `prisma-result.repository.ts`, `prisma-result.mapper.ts` | Documented Phase 4.1–4.2 direct repository integration works cleanly without M08 churn | M08 & M10 Devs | None formal from M08 | `PENDING` | Works operationally without modifying M08; formal contract acknowledgment pending |
| `Phase 5 Open Question — Notifications` (`FR-M10-17`) | Which notification events (`FINALIZED`, `PUBLISHED`, `APPEAL_REVISED`) should be sent and to whom? | No M11 module or contract exists in repository; M10 emits no notifications *(tracked outside `UD-M10-01..16`)* | Missing M11 module, `result-finalization.service.ts`, future `/publish` | Emit `RESULT_PUBLISHED` to owning `STUDENT` (plus optional confirmation to examiner/dept head); non-blocking post-commit | M11 Owner / Dept Head | None | `PENDING` | **Phase 5.5 M11 integration BLOCKED** |
| `Phase 5 Open Question — Advisor Published Access` | May an `ADVISOR` view published results of their assigned advisee group(s)? | `ADVISOR` is denied (`403 FORBIDDEN`) on all `/api/v1/results/*` endpoints (`SECURITY.md`, `result.routes.ts`); no advisee endpoint exists | `result.routes.ts`, `result-authorization.ts`, `SECURITY.md` | Keep `ADVISOR` excluded until explicit policy confirms read-only advisee published-result scope | Dept Head | None (`TO CONFIRM` in `SECURITY.md`) | `PENDING` | **Advisor result access BLOCKED (`403`)** |
| `Phase 5 Open Question — Acceptance & Deployment` | Who authorizes departmental acceptance and production deployment? | Sign-off template prepared ([`PHASE_5_PART_1_ACCEPTANCE_PACKAGE.md` — Section 18: Departmental Approval & Sign-Off Template](PHASE_5_PART_1_ACCEPTANCE_PACKAGE.md#18-departmental-approval--sign-off-template)); no sign-off yet *(tracked outside `UD-M10-01..16`)* | Governance & Release Gate | `DEPARTMENT_HEAD` + Project Coordinator / Academic Admin after `DAT-M10-01..15` | Dept Head / Academic Admin | None | `PENDING` | **Production deployment BLOCKED** |

---

## 3. Decision-Impact Matrix

| Decision | Affected Implementation | Can Proceed Without Approval? | Current Code State |
| --- | --- | --- | --- |
| `UD-M10-06` Finalizer authority | `POST /api/v1/results/:id/finalize`, `PATCH /individual-mark` | **No** for changing finalizer role (`DEPARTMENT_HEAD` remains blocked) | Assigned `EXAMINER_COMMITTEE` provisional rule active; `DEPARTMENT_HEAD` read/validate only |
| `UD-M10-07` Publisher authority & workflow | `POST /api/v1/results/:id/publish`, batch publish UI | **No** | **Withheld (`404`)** |
| `UD-M10-13` Academic cycle selection | Default UI cycle selector, cycle-level queries | **Only where explicit `academicCycleId` is supplied** | Explicit `academicCycleId` filter implemented; no auto-active guessing |
| `UD-M10-15` Examiner assignment authority | `IExaminerAssignmentReader` / `isExaminerAssigned` | **No** for adding `Grade.examinerId` fallback | Strict fail-closed `DefenseRecord.examinerId` enforced |
| `UD-M10-16` Ingestion trigger authority | `POST /api/v1/results/ingest`, M08 auto-trigger | **Only under manual `EXAMINER_COMMITTEE` trigger** | Assigned examiner manual trigger active; `DEPARTMENT_HEAD` & auto-M08 blocked |
| `UD-M10-03` Weekly advisor scores | `calculateFinalGrade` | **No** | Uses strictly `30/30/20/20 = 100` |
| `UD-M10-10` Appeal workflow & republication | `APPEAL_REVISED` flow, M09 integration | **No** | DB `resultVersion`/`APPEAL_REVISED` schema only; API/UI blocked |
| `FR-M10-17` / M11 notifications | Post-commit event emission | **No** | Blocked (M11 missing from codebase) |
| Departmental acceptance & release sign-off | Production cutover | **No** | `DAT-M10-01..15` `PENDING` |

---

## 4. Work That Can Continue Safely vs. Blocked Work

- **Safe to Execute Immediately:**
  - Read-only code inspection and documentation (Phase 5.1–5.2 deliverables).
  - Running automated unit, API, security, PostgreSQL integration, cross-module acceptance (`M01 -> M02 -> M08 -> M10`), lint, typecheck, and build verification (Phase 5.6).
  - Maintaining non-breaking bug fixes, documentation alignment, and release-readiness handover packaging (Phase 5.7).
- **Strictly Blocked Pending Explicit Approval / Upstream Contract:**
  - Modifying RBAC on `/finalize` or `/ingest` (`UD-M10-06`, `UD-M10-16`).
  - Relaxing examiner assignment fallback (`UD-M10-15`).
  - Implementing `POST /api/v1/results/:resultId/publish` and publish UI (`UD-M10-07`).
  - Implementing M11 notification hooks (requires M11 contract + `FR-M10-17` confirmation).
  - Implementing appeal revision & republication endpoints (`UD-M10-10` + M09).
  - Changing grading weights/precision/letter grades (`UD-M10-03`, `UD-M10-05`, `UD-M10-12`).
