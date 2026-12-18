# Module 10 Advisor Evaluation — Approved Requirements

**Document ID:** M10-AE-REQ-001  
**Phase:** 0 — Requirements and contract definition  
**Status:** Approved decisions captured; implementation not authorized by this document  
**Applies to:** Current academic cycle, as identified by the approved academic-cycle policy

## 1. Purpose and scope

The Project Advising Evaluation Form supplies the existing Individual 20-mark component of the Module 10 final result. It replaces the Examiner-entered Individual source for the current academic cycle. It is not a fifth component and must not add another 20 marks.

The Advisor prepares and submits an evaluation for an assigned project group. A Department Head reviews and approves it. M10 consumes the approved evaluation to populate each member's Individual component when a final result is finalized.

This feature does not alter M02 group/advisor assignment, M08 defense workflow, M07 weekly supervision, or the existing 30/30/20/20 total policy.

## 2. Approved grading contract

| Criterion | Name | Maximum | Scope |
| --- | --- | ---: | --- |
| CP1 | Attendance | 3 | Individual student |
| CP2 | Active Participation | 3 | Individual student |
| CP3 | Technical Knowledge & Skills | 4 | Individual student |
| CP4 | Response to Advisor Feedback | 4 | Individual student |
| CP5 | Roles and Responsibility | 3 | Individual student |
| CP6 | Overall Performance of the Team | 3 | One shared score for the group |
| **Advisor Evaluation** | **CP1 + CP2 + CP3 + CP4 + CP5 + CP6** | **20** | **Per-student result using shared CP6** |

For student `s` in group `g`:

`advisorEvaluation(s) = CP1(s) + CP2(s) + CP3(s) + CP4(s) + CP5(s) + CP6(g)`

All six scores are non-negative and no greater than their stated maxima. The resulting score is bounded by 0–20.

The final result remains:

`totalMark = documentationMark(0..30) + implementationMark(0..30) + proposalMark(0..20) + advisorEvaluation(0..20)`

The backend remains authoritative for validation and calculation. A caller-supplied total is never authoritative.

## 3. M08 relationship and source ownership

- M08 continues to own the examiner defense grade, including the existing `INDIVIDUAL` GradeComponent and its M08 audit history. M08 implementation and schema are not changed by this extension.
- M08's current submit contract still requires the examiner to provide an Individual value. Since M08 is unchanged, that value remains required for M08 submission but is historical/non-authoritative for this cycle's M10 final mark.
- For the current academic cycle, M08 `INDIVIDUAL` is retained as historical M08 data, but it is not the authoritative M10 Individual 20-mark value.
- M10 must not copy, merge, average, or overwrite the Advisor Evaluation using the M08 Individual value. It must not permit two independent writers to determine the same final component.
- Existing M10 Individual mark edit controls and endpoint must be disabled/rejected for current-cycle evaluations once this source policy is enabled. M10 should continue consuming M08 Documentation, Implementation, and Proposal unchanged.
- M10 may ingest an eligible M08 submitted grade before an Advisor Evaluation exists. In that case the result remains incomplete for finalization; the existing M08 Individual score must not make it appear complete.
- M10 obtains the Individual value from a complete, Department-Head-approved evaluation for the matching current-cycle group and student. It records the consumed evaluation identity/version with the result's immutable source snapshot.
- Results from other cycles retain their existing policy unless a separately approved policy changes them.

## 4. Workflow and state transitions

The Advisor Evaluation lifecycle is:

`DRAFT → SUBMITTED → APPROVED`

1. An authenticated Advisor is resolved to the M02 `Advisor` profile using the authenticated user's ID.
2. The system verifies that the profile has an active M02 `AdvisorAssignment` for the target group.
3. The assigned Advisor creates/edits a DRAFT containing CP1–CP5 for the eligible students and one shared CP6 group score.
4. The Advisor submits a complete evaluation. Submission records actor, timestamp, and version and makes the submitted version available for Department Head review.
5. A Department Head reviews the evaluation and approves it. Approval records reviewer, timestamp, and the exact submitted version.
6. M10 finalization validates the approved evaluation for the result's group, cycle, student, and version; derives the Individual component; calculates the four-component total; and snapshots the source atomically.
7. Published results remain immutable under the existing M10 publication policy.

No transition beyond those listed is approved. In particular, edit-after-submit, rejection, return-for-correction, resubmission, replacement after approval, reassignment during review, and amendment after M10 consumption require explicit policy before implementation. Do not invent a `REJECTED` or `RETURNED` status as part of Phase 0.

## 5. Authorization and privacy

| Action | Advisor | Department Head | Examiner Committee | Student | Super Admin / Proposal Committee |
| --- | --- | --- | --- | --- | --- |
| List evaluations | Own currently assigned groups only | Department-wide | No | No | No |
| Read a draft/submitted evaluation | Own currently assigned group only | Department-wide | No | No | No |
| Create/update a DRAFT | Own currently assigned group only | No | No | No | No |
| Submit an evaluation | Own currently assigned group only | No | No | No | No |
| Approve a submitted evaluation | No | Department-wide | No | No | No |
| View an approved score as part of a result | No additional access granted by this feature | Existing Department Head scope | Existing assigned-defense scope | Own PUBLISHED result only | No |
| Change M08 examiner grade | No | Existing M08 policy | Existing M08 policy | No | No |

Authorization requirements:

- Never accept client-provided `advisorId` as authority. Resolve advisor identity from the authenticated user and require an Advisor profile.
- Recheck active assignment on every Advisor read/write, including submission. Historical assignment rows remain for attribution, not active write access.
- Enforce Department Head review scope server-side; never trust a client-supplied role, group scope, reviewer ID, or evaluation status.
- Preserve M10's existing student rule: a student can access only their own published result. Draft, submitted, and approved advisor records are not directly visible to students unless separately authorized; published result details follow the approved student DTO contract.
- Preserve the existing exclusion of Super Admin from academic grading authority.

## 6. Current academic cycle and eligible students

Evaluations are linked to a single M02 `ProjectGroup` and its `AcademicCycle`; group/cycle association is server-derived. The evaluation is for the current academic cycle only. Existing `AcademicCycle` has date boundaries rather than an `isActive` flag, and multiple date-overlapping cycles may exist. Cycle resolution must therefore use the existing M10 cycle resolver and fail closed or require explicit resolution if more than one cycle is current; it must not guess.

The specific roster cut-off is not approved yet. Candidate policies include active membership at evaluation creation, submission, or defense/result ingestion. The implementation must snapshot the chosen student roster and score-to-student mapping so later GroupMember changes cannot silently change an evaluation or already-consumed result.

## 7. Existing implementation facts and documentation drift

- M08 `Grade` and `GradeComponent` are per-student; M08 stores Documentation, Implementation, Proposal, and Individual marks. Its submitted grades are locked by the M08 grade mutation path.
- M10 `FinalResult` is per student and currently ingests all four marks from a submitted M08 grade. M10 separately permits an assigned Examiner Committee user to edit the Individual value while the result is DRAFT.
- M10 finalization checks the submitted/completed M08 source, requires all four components, calculates the total server-side, and records history/audit. This must change for current-cycle Individual sourcing while preserving the M08 checks for the other three components.
- M02 groups belong to a cycle; active group membership is represented by `GroupMember.leftAt IS NULL`. Advisor identity is an `Advisor` profile associated with a `User`; assignment history uses `AdvisorAssignment.endedAt`.
- M07 weekly `StudentEvaluation` is linked to a weekly report and is repeatable by student/reporting week. It contains a separate optional rating and narrative feedback; it is not the approved final rubric and must not be reused as M10 Advisor Evaluation storage.
- Current M10 routes expose Department Head ingestion, Department Head publication (single and batch), examiner draft edit/finalization, and students' own published results. `API_DESIGN.md` and portions of `PHASE_5_PART_2_POLICY_DECISION_REGISTER.md` still describe publication as blocked and/or Department Head ingestion as pending. `SECURITY.md`, `REQUIREMENTS.md`, and comments in authorization code should also be reconciled with the actual route/service behavior before release documentation is relied upon.
- Current Advisor access to `/api/v1/results/*` is denied. This extension must add only the explicitly scoped Advisor Evaluation operations; it must not grant Advisors broad M10 result access.

## 8. Acceptance criteria

1. Every criterion accepts 0 and its maximum and rejects missing, negative, over-maximum, non-finite, or malformed scores.
2. CP1–CP5 are keyed to the correct active/approved student roster; CP6 is stored once per group evaluation and is applied equally to each eligible member.
3. The individual evaluation sum never exceeds 20; the M10 final total is exactly the sum of Documentation, Implementation, Proposal, and the derived Advisor Evaluation, never greater than 100.
4. M08 Individual remains unchanged in M08 and cannot overwrite the current-cycle Advisor Evaluation component in M10.
5. Only the currently assigned Advisor can work on that group's DRAFT; reassigned/unauthorized Advisors cannot read or modify it.
6. Only a Department Head can approve a submitted evaluation; approvals are linked to the exact evaluation version.
7. M10 cannot finalize a current-cycle result without a matching approved evaluation. Finalization atomically records the derived Individual score and immutable source ID/version.
8. Repeated ingestion is idempotent and does not overwrite existing M10 results. Existing DRAFT, FINALIZED, and PUBLISHED records are never silently recalculated or mutated during rollout.
9. Published results remain immutable and students can see only their own published result.
10. Tests cover authorization, lifecycle, roster consistency, concurrency, source/version checks, legacy behavior, and no double-counting.

## 9. Confirmed policy decisions (formerly unresolved)

1. **Decimal precision:** Whole numbers and decimals up to **2 decimal places** are valid (e.g., `0`, `1`, `2.5`, `2.75`); `2.755` is invalid. Exact decimal arithmetic is used without additional rounding.
2. **Academic-cycle overlap:** Fail closed if multiple `AcademicCycle` date ranges match; never guess or silently pick the first matching cycle.
3. **Student roster cut-off:** Frozen at **submission** using active M02 `GroupMember` (`leftAt IS NULL`) at the moment of submission.
4. **Advisor reassignment:** A newly assigned Advisor must not automatically take over an existing evaluation from a previous Advisor; fail closed and document for departmental clarification.
5. **Department Head return for correction:** `SUBMITTED → RETURNED → SUBMITTED → APPROVED` is supported. Returning requires a non-empty reason, records actor/timestamp/version, and preserves all prior snapshots in history. No `REJECTED` state is implemented.
6. **Post-approval amendments:** Direct modification or post-approval amendment is not permitted.
7. **Existing current-cycle results:** Existing `DRAFT`, `FINALIZED`, and `PUBLISHED` results are preserved without silent overwrite or recalculation. Current-cycle `DRAFT` finalization requires a matching `APPROVED` Advisor Evaluation.
8. **Student visibility:** Before publication, students cannot access `DRAFT`, `SUBMITTED`, `RETURNED`, or unpublished `APPROVED` evaluations. After publication, students can see their own CP1–CP6 breakdown and derived Individual mark via a dedicated student DTO, without internal review remarks or private advisor comments.

## 10. References

- Existing implementation design and prior inspection: `ADVISOR_EVALUATION_PHASE_1_ANALYSIS.md`
- Existing M10 requirements: `REQUIREMENTS.md`
- Existing M10 API design: `API_DESIGN.md`
- Existing M10 database design: `DATABASE_DESIGN.md`
- Existing M10 security policy: `SECURITY.md`
- Existing M10 policy register: `PHASE_5_PART_2_POLICY_DECISION_REGISTER.md`
