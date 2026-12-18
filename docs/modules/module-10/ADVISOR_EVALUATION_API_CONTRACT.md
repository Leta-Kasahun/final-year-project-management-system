# Module 10 Advisor Evaluation — API and Frontend Contract

**Document ID:** M10-AE-API-001  
**Phase:** 0 — Proposed contract  
**Status:** Proposed; no routes, DTOs, or UI implemented  
**Depends on:** `ADVISOR_EVALUATION_REQUIREMENTS.md` and `ADVISOR_EVALUATION_DESIGN.md`

## 1. Contract conventions

- Base path proposal: `/api/v1/results/advisor-evaluations`.
- All routes require the existing `authenticate` and `requireFirstLoginComplete` middleware.
- Validate all request bodies and query parameters with strict schemas. Ignore no unexpected write fields.
- Actor and scope are derived server-side from the authenticated identity. Requests must not authorize through `advisorId`, `approvedById`, `studentUserId`, role, or client-provided status.
- Standard response envelope: `{ "success": true, "data": ... }`; errors use the existing M10 error envelope and status conventions.
- Write requests use expected version concurrency control and are not automatically retried by the client.
- Consider adding these static child routes before any `/:resultId` route in the existing M10 router, or mount a dedicated router. Do not let a path be interpreted as a result ID.

## 2. Proposed DTOs

### 2.1 Evaluation summary

```ts
interface AdvisorEvaluationSummary {
  id: string;
  groupId: string;
  groupName: string;
  academicCycleId: string;
  academicCycleName: string;
  advisorId: string;          // profile ID for authorized internal view
  advisorName: string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED";
  version: number;
  rosterCount: number;
  submittedAt: string | null;
  submittedById: string | null;
  approvedAt: string | null;
  approvedById: string | null;
  approvedVersion: number | null;
  updatedAt: string;
}
```

If privacy policy disallows names/actor IDs in a view, use a reduced DTO for that role. The student result DTO must not expose evaluation audit metadata.

### 2.2 Evaluation detail

```ts
interface AdvisorEvaluationStudent {
  studentId: string;          // M02 Student profile ID
  studentName: string;
  universityStudentId: string | null;
  cp1Mark: number | null;     // 0..3
  cp2Mark: number | null;     // 0..3
  cp3Mark: number | null;     // 0..4
  cp4Mark: number | null;     // 0..4
  cp5Mark: number | null;     // 0..3
  advisorEvaluationMark: number | null; // derived with shared CP6; never caller-authoritative
}

interface AdvisorEvaluationDetail extends AdvisorEvaluationSummary {
  rubricVersion: string;
  advisorAssignmentId: string;
  cp6Mark: number | null;     // one group-shared 0..3 value
  students: AdvisorEvaluationStudent[];
  currentRoster: Array<{
    studentId: string;
    studentName: string;
    universityStudentId: string | null;
    isInEvaluationSnapshot: boolean;
  }>;
  canEdit: boolean;
  canSubmit: boolean;
  canApprove: boolean;
}
```

`can*` values are UX hints only; backend authorization is authoritative. Never trust a request echo of the roster or IDs as scope.

### 2.3 Evaluation history entry

```ts
interface AdvisorEvaluationHistoryEntry {
  id: string;
  evaluationId: string;
  action: "CREATED" | "DRAFT_UPDATED" | "SUBMITTED" | "APPROVED";
  actorId: string;
  actorName: string;
  version: number;
  previousState: AdvisorEvaluationSnapshot | null;
  newState: AdvisorEvaluationSnapshot;
  reason: string | null;
  createdAt: string;
}

interface AdvisorEvaluationSnapshot {
  status: "DRAFT" | "SUBMITTED" | "APPROVED";
  version: number;
  groupId: string;
  academicCycleId: string;
  advisorId: string;
  rubricVersion: string;
  cp6Mark: number | null;
  students: Array<{
    studentId: string;
    cp1Mark: number | null;
    cp2Mark: number | null;
    cp3Mark: number | null;
    cp4Mark: number | null;
    cp5Mark: number | null;
  }>;
}
```

The history payload may need server-side redaction by role. Keep student published-result payloads separate from advisor evaluation audit.

### 2.4 Final result component source

Keep the existing `individualMark` field to preserve the 100-point grading contract. For the current-cycle evaluation source, propose additive source metadata:

```ts
interface AdvisorEvaluationSource {
  evaluationId: string;
  approvedVersion: number;
  rubricVersion: string;
  cp1Mark: number;
  cp2Mark: number;
  cp3Mark: number;
  cp4Mark: number;
  cp5Mark: number;
  cp6Mark: number; // snapshot of shared group mark
  individualMark: number; // exactly the sum of CP1..CP6
}
```

Expose this breakdown to Department Head and student results only after visibility policy is confirmed. The existing final result total and component maxima remain unchanged.

## 3. Proposed endpoints

| Method and path | Request/query | Result | Roles |
| --- | --- | --- | --- |
| `GET /advisor-evaluations` | Optional `academicCycleId`, `status`, `groupId`, `page`, `limit` | Paginated summaries for caller's assigned groups; Head gets department-wide list | Advisor; Department Head |
| `GET /advisor-evaluations/:groupId` | Group path only; no actor IDs | Detail and server-derived roster/current cycle | Assigned Advisor; Department Head |
| `PUT /advisor-evaluations/:groupId` | Draft body below | Created or updated DRAFT detail | Currently assigned Advisor |
| `POST /advisor-evaluations/:groupId/submit` | `{ expectedVersion }` | SUBMITTED detail | Currently assigned Advisor |
| `POST /advisor-evaluations/:groupId/approve` | `{ expectedVersion }` | APPROVED detail | Department Head |
| `GET /advisor-evaluations/:groupId/history` | `page`, `limit` | Paginated history | Assigned Advisor; Department Head |

Reject access to any group not currently assigned to the Advisor with the repository-standard authorization/not-found behavior, consistently avoiding ID enumeration. Department Head read and approval must be department-scoped.

### 3.1 Draft body

```json
{
  "expectedVersion": 2,
  "cp6Mark": 2.5,
  "students": [
    {
      "studentId": "m02-student-profile-id",
      "cp1Mark": 3,
      "cp2Mark": 2.5,
      "cp3Mark": 4,
      "cp4Mark": 3,
      "cp5Mark": 3
    }
  ]
}
```

- Creation may omit `expectedVersion`; update requires it. This distinction must be represented by separate create/update semantics or carefully validated optional version.
- The client cannot choose `advisorId`, `academicCycleId`, roster authority, status, approved actor, or derived total.
- Server verifies all IDs against the group, chosen current-cycle rule, and frozen roster. Require a decision on whether drafts may be incomplete; proposed default is incomplete drafts may save, but submission is all-or-nothing and requires all current roster members and scores.
- Decimal input is provisional pending precision approval.

### 3.2 Submit and approve

Submit: `POST /:groupId/submit`

```json
{ "expectedVersion": 3 }
```

Approve: `POST /:groupId/approve`

```json
{ "expectedVersion": 4 }
```

Approval applies only to the exact SUBMITTED version. It records the Head actor/time and `approvedVersion`. No `reject`, `return`, `reopen`, or `resubmit` endpoint is specified until its policy is approved.

### 3.3 Result finalization readiness contract

Existing `POST /api/v1/results/:resultId/validate` should remain read-only and add evaluation readiness blockers for current-cycle results, including:

- Advisor Evaluation absent;
- not submitted or not approved;
- wrong group/cycle/student;
- incomplete/invalid criterion scores or roster mismatch;
- evaluation approval/source version mismatch.

When ready, response should include the derived 0–20 Individual value and calculated final total. The result API must identify that the Individual component's source is Advisor Evaluation without allowing the client to supply that value during finalization. Existing finalization request remains `{ "expectedVersion": n }`.

The individual-mark update endpoint remains in the current code. For current-cycle evaluation-backed results, its use must be rejected; remove/hide it only in a way that preserves unaffected legacy-cycle behavior.

## 4. Authorization matrix

| Route/action | Advisor | Department Head | Examiner Committee | Student | Super Admin / Proposal Committee |
| --- | --- | --- | --- | --- | --- |
| List summaries | Own active assignments | All department groups | Denied | Denied | Denied |
| Group detail | Own active assignment | Department read | Denied | Denied | Denied |
| Draft create/update | Own active assignment, DRAFT only | Denied | Denied | Denied | Denied |
| Submit | Own active assignment, DRAFT only | Denied | Denied | Denied | Denied |
| Approve | Denied | Submitted evaluation only | Denied | Denied | Denied |
| Evaluation history | Own active assignment | Department read | Denied | Denied | Denied |
| Final result views/actions | No new access | Existing M10 scope | Existing assigned-defense scope | Own published only | Existing denial |

Every route also requires completed first-login setup per existing M10 middleware. Authorization is enforced in middleware and service/repository scope checks; UI hiding alone is insufficient.

## 5. Frontend contract

### Advisor screen

Add a dedicated Advisor Evaluation workspace under the Advisor dashboard:

- List groups currently assigned to the authenticated Advisor, filtered to current cycle and displaying evaluation state/completion.
- Open group detail with its eligible roster, per-student CP1–CP5 fields and one shared CP6 field.
- Display each student's derived CP1–CP6 subtotal as read-only preview; do not send a trusted total.
- Save DRAFT, surface validation errors, use expected-version checks, and confirm Submit.
- Read-only view for submitted/approved evaluations and history. Disable edits after submission unless future policy explicitly grants a return/reopen flow.

### Department Head screen

Add evaluation review to Department Head results monitoring:

- Department-wide list with current cycle, group, Advisor, completion state, submission timestamp, and status filters.
- Detail view of CP1–CP5 per student and shared CP6, derived totals, roster, and history.
- Approve only a submitted version; show the exact approved version and confirmation.
- No score editing by Department Head under current approved requirements.

### Existing M10 result screens

- Show `Individual` as “Advisor Evaluation” for current-cycle evaluation-backed results, with CP breakdown when allowed.
- Keep Documentation 30, Implementation 30, Proposal 20 and Total 100.
- Remove/disable Examiner Committee “Edit individual mark” on applicable current-cycle rows.
- Show missing/unapproved evaluation readiness as a blocker to finalization; never show an M08 Individual mark as a substitute.
- In student My Results, preserve own-published-only access and show the approved public fields. Student CP breakdown visibility and advisor comments remain unresolved.
- Preserve legacy cycle display and result contract without re-labeling historical examiner marks as Advisor Evaluation.

## 6. Error and conflict semantics

Use existing error middleware:

- `400 VALIDATION_ERROR`: invalid scores, missing required submitted roster entries, unknown body keys.
- `401 UNAUTHORIZED`: missing/invalid authentication or incomplete required login state.
- `403 FORBIDDEN` or consistent concealed `404 NOT_FOUND`: caller is not eligible for the requested group/action.
- `404 NOT_FOUND`: no group/evaluation exists within caller's visible scope.
- `409 CONFLICT`: stale `expectedVersion`, wrong lifecycle state, already approved version, source version changed, or attempted current-cycle examiner Individual edit.

Do not return a success-shaped response for a failed or partial approval. Evaluation submit/approval writes and history/audit writes are atomic.

## 7. API policy questions before implementation

Confirm decimal precision, draft completeness, cycle resolution when overlapping, list filters, roster cut-off, assignment-change access, history redaction, and publication CP visibility. Do not implement rejection/reopen/resubmission endpoints without approved transitions.

## 8. References

See `ADVISOR_EVALUATION_REQUIREMENTS.md`, `ADVISOR_EVALUATION_DESIGN.md`, and `ADVISOR_EVALUATION_IMPLEMENTATION_PLAN.md`.
