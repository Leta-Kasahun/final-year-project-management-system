# Module 10 Advisor Evaluation — Data and Workflow Design

**Document ID:** M10-AE-DES-001  
**Phase:** 0 — Design proposal  
**Status:** Design only; no Prisma changes or migrations created  
**Depends on:** `ADVISOR_EVALUATION_REQUIREMENTS.md`

## 1. Architectural boundary

Implement Advisor Evaluation as an M10-owned, summative evaluation workflow. Keep its persistence separate from:

- M08 `Grade` / `GradeComponent`, which remain the source of the defense examiner's four-component submission and audit;
- M07 `StudentEvaluation`, which remains weekly supervision data and is not final-grade data; and
- M10 `FinalResult` / `ResultHistory`, which remain the authoritative final result and result lifecycle.

The M10 integration reads M02 `ProjectGroup`, `GroupMember`, `Advisor`, `AdvisorAssignment`, `AcademicCycle`, and `Student` relationships. Do not alter M02 or M08 implementation.

## 2. Proposed relational model

### 2.1 `AdvisorFinalEvaluation` header

One logical evaluation is for one M02 group in one academic cycle.

| Field | Type/meaning |
| --- | --- |
| `id` | UUID primary key |
| `groupId` | FK to M02 `ProjectGroup`; authoritative group |
| `academicCycleId` | FK to the same cycle as the group |
| `advisorId` | FK to M02 `Advisor` profile; evaluator identity |
| `advisorAssignmentId` | FK or immutable snapshot of the M02 assignment under which this evaluation was created |
| `status` | `DRAFT`, `SUBMITTED`, or `APPROVED` |
| `version` | Monotonic optimistic-concurrency version |
| `rubricVersion` | Identifier for the approved CP1–CP6 rubric |
| `cp6Mark` | Shared group score, decimal-compatible, maximum 3 |
| `rosterSnapshot` | Immutable list of student profile IDs in scope, or equivalent normalized snapshot relation |
| `createdById`, `updatedById`, `submittedById`, `approvedById` | User actor IDs; approval actor must be a Department Head |
| `createdAt`, `updatedAt`, `submittedAt`, `approvedAt` | Lifecycle timestamps |
| `approvedVersion` | Exact submitted evaluation version approved |

Suggested key: unique logical evaluation identity `(groupId, academicCycleId, revisionNumber)` or equivalent versioned revision relationship. A strict unique `(groupId, academicCycleId)` is only appropriate if the approved correction/revision policy permits editing one stable record; that policy remains open.

### 2.2 `AdvisorFinalEvaluationStudent` rows

One row per student in the evaluation's snapshotted eligible roster.

| Field | Type/meaning |
| --- | --- |
| `id` | UUID primary key |
| `evaluationId` | FK to `AdvisorFinalEvaluation` |
| `studentId` | FK to M02 `Student` profile |
| `cp1Mark` | Attendance, 0–3 |
| `cp2Mark` | Active Participation, 0–3 |
| `cp3Mark` | Technical Knowledge & Skills, 0–4 |
| `cp4Mark` | Response to Advisor Feedback, 0–4 |
| `cp5Mark` | Roles and Responsibility, 0–3 |
| `createdAt`, `updatedAt` | Row timestamps |

Enforce unique `(evaluationId, studentId)`. Do not persist a separately editable student total; derive it from CP1–CP5 and the header's shared CP6.

### 2.3 Evaluation history

Use an append-only `AdvisorFinalEvaluationHistory` (or an equivalent M10 audit ledger) with:

- evaluation and version;
- action (`CREATED`, `DRAFT_UPDATED`, `SUBMITTED`, `APPROVED`, and only later-approved correction actions);
- actor user ID, timestamp, optional reason;
- previous/new snapshot, including group, cycle, roster, CP1–CP6 and rubric version.

Every write to the evaluation header/rows and its history/audit record belongs to one database transaction. Do not overwrite the submitted/approved snapshot without preserving it.

### 2.4 `FinalResult` source snapshot/link

For current-cycle results consuming this rubric, associate each result with:

- `advisorEvaluationId`;
- the approved evaluation version and `rubricVersion`;
- the relevant student row ID or immutable CP1–CP5 snapshot;
- the shared CP6 snapshot;
- the derived `individualMark` value.

Keep the existing `FinalResult.individualMark` field as the numeric 0–20 component consumed by the existing calculation/publication contract. Extend M10 result history snapshots with the source identity/version and CP breakdown needed to prove how the subtotal was derived. A foreign-key linkage alone is insufficient if an approved evaluation can later be revised; preserve the consumed values/version immutably.

The source linkage should be nullable for legacy results and for non-current-cycle result policy. It must not force a data rewrite of existing result rows.

## 3. Group, cycle, membership, and advisor assignment

- Derive group and academic cycle from the M02 `ProjectGroup`; reject any inconsistent cycle rather than trusting client-supplied IDs.
- `GroupMember.leftAt IS NULL` identifies active membership in the current schema. At submission, compare submitted CP1–CP5 rows with the approved roster rule and snapshot the exact roster. Whether the roster is frozen at creation or submission remains a policy question.
- Store Advisor profile ID and the specific active assignment identity for attribution. Resolve the profile from `authenticatedUser.id`, then verify `AdvisorAssignment.endedAt IS NULL` on every advisor write.
- Assignment history is retained by M02. Reassignment must not erase the old evaluation audit. The policy for a newly assigned Advisor taking over a DRAFT or starting a revision is unresolved.
- Current-cycle resolution uses existing M10 date-range behavior; because cycles can overlap, do not silently select one if there is more than one matching current cycle.

## 4. State and permission model

```text
DRAFT --assigned Advisor submits--> SUBMITTED
SUBMITTED --Department Head approves--> APPROVED
```

| From | Action | Role and scope | To | Atomic effects |
| --- | --- | --- | --- | --- |
| none | Create draft | Current assigned Advisor, target group | DRAFT | Header, initial roster/rows and CREATED history |
| DRAFT | Save/update draft | Same currently assigned Advisor | DRAFT, version + 1 | Update CP values and append before/after history |
| DRAFT | Submit | Same currently assigned Advisor | SUBMITTED, version + 1 | Validate roster/marks; record submit actor/time/version/history |
| SUBMITTED | Review/read | Department Head, department-wide | SUBMITTED | No mutation |
| SUBMITTED | Approve | Department Head | APPROVED | Record approver/time/approvedVersion and history |
| APPROVED | Consume in result finalization | Existing M10 finalizer after source validation | Result remains DRAFT then FINALIZED | Lock/capture approved source version and derived subtotal atomically |

Post-submit edits, rejection/return, resubmission, approved revision, and post-consumption changes are deliberately not transitions until approved. A submitted evaluation must not be silently edited while the Department Head is reviewing it.

Department Head retains current M10 result monitoring/publication roles. Approval of an Advisor Evaluation does not itself finalize or publish M10 results. Publication remains the existing Department Head-only action.

## 5. M08 and M10 integration behavior

### Ingestion

M08 remains unchanged, including its four component fields. M10 ingestion must distinguish the current-cycle source policy:

- accept the M08 submitted grade and its three examiner-owned final-result components (Documentation, Implementation, Proposal);
- treat M08 Individual as non-authoritative for current-cycle M10 results;
- do not let an absent Advisor Evaluation prevent idempotent creation of a DRAFT, but mark the result as incomplete for finalization;
- never overwrite existing `FinalResult` data when ingestion is retried.

The M08 `INDIVIDUAL` component remains available in M08's own grade/audit record. It is not merged with or added to CP1–CP6.

### Validation and finalization

Before finalization, M10 validates that the Advisor Evaluation:

1. belongs to the result's group and current academic cycle;
2. contains the result's student in the approved roster;
3. is `APPROVED`, and `approvedVersion` matches the immutable submitted version;
4. has complete in-range CP1–CP6 values;
5. has not changed since the version being consumed.

In the finalization transaction, lock/check the M10 result and evaluation source; derive Individual = CP1+CP2+CP3+CP4+CP5+CP6; calculate the total using the existing four-component calculation; persist source identity/version and derived score; increment result version; append M10 ResultHistory and AuditLog. A concurrent evaluation revision must either be excluded by policy/lock or cause a conflict, never allow a mixed snapshot.

For current-cycle results, `PATCH /:resultId/individual-mark` must fail closed rather than provide a competing M10 Individual writer. Keep the route only if it can safely remain available for unaffected legacy cycles; otherwise return a conflict/validation response for current-cycle records. The exact rollout is an implementation decision subject to requirements and migration approval.

### Existing result records

- **DRAFT:** Never auto-overwrite from the advisor submission or a re-ingestion. Require an approved migration/transition process that retains old mark and history before linking a new evaluation.
- **FINALIZED:** Do not recalculate automatically. A changed official mark requires an approved revision/appeal workflow; ordinary finalization cannot reopen it.
- **PUBLISHED:** Immutable. Do not change marks, source links, or snapshots during rollout. Any official correction must use an approved appeal/republication mechanism, not this extension.

## 6. Consistency and concurrency

- Use optimistic version checks on draft writes, submit, and approval; require the expected version in write requests.
- Make submission and approval transactional with history and audit.
- Finalization should bind to one approved evaluation version in the same transaction as result persistence.
- Add database uniqueness for roster rows and logical evaluation revision identifiers. Exact uniqueness across group/cycle remains tied to correction policy.
- Ingestion remains idempotent by existing unique M08 `gradeId`; retries must not reset or replace Advisor Evaluation data or current M10 rows.
- Restrict destructive cascades: audit/source snapshots should remain available if a group assignment ends or the evaluation is superseded.

## 7. Migration and compatibility risks

1. Existing schema stores one `individualMark` and does not store criterion detail. New columns/tables should be additive; do not alter historical M10 migrations.
2. Existing current-cycle DRAFT/FINALIZED rows may already contain an examiner Individual score. Do not backfill, overwrite, or approve those values implicitly.
3. Published results must not change. Their current `individualMark` and total remain authoritative historical publication values.
4. M10 ingestion presently requires all four M08 components and copies the Individual mark. M10 validation/finalization also requires an Individual mark. These paths must change coherently for the approved source, while M08 remains untouched.
5. Student published result DTO currently exposes a single Individual mark. Adding criteria is an additive but privacy-sensitive contract change; keep the subtotal stable and expose criteria only as approved.
6. New uniqueness choices, roster snapshots, advisor reassignment, and corrections can cause migration/data conflicts if policy is not resolved first.
7. Decimal precision is still unclear although the current database uses `Decimal(5,2)`. Align score schema, arithmetic, client validation, and displayed maxima with the final decision.
8. Existing M10 documentation contains stale permission/publication statements. Documentation should be reconciled against implemented routes in Phase 0/1 rather than used as the authorization source.

## 8. Design choices requiring final policy

- Decimal precision and rounding.
- Current-cycle selection when date ranges overlap.
- Roster cut-off and late group membership changes.
- Advisor assignment changes across draft/submission/review.
- Return/reject/resubmit and post-approval revision states.
- Unique evaluation/revision cardinality.
- Handling current-cycle M10 DRAFT and FINALIZED records.
- Whether published student results include the six criterion marks, advisor comments, or only the existing Individual subtotal.
- Whether an approved evaluation can be used by finalization after the current M02 advisor assignment ends.

## 9. References

See `ADVISOR_EVALUATION_REQUIREMENTS.md`, `ADVISOR_EVALUATION_API_CONTRACT.md`, and `ADVISOR_EVALUATION_IMPLEMENTATION_PLAN.md`.
