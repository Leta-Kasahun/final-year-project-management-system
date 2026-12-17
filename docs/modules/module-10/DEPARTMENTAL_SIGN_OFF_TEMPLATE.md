# Module 10 — Departmental UAT & Sign-Off Template

**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** `PENDING` (Awaiting Stakeholder Execution)

## 1. UAT Execution Matrix (`DAT-M10-01` through `DAT-M10-15`)

| Scenario ID | Objective | Required Role | Preconditions | Execution Steps | Expected Result | Actual Result | Evidence | Tester Name | Execution Date | Pass/Fail | Departmental Approval |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `DAT-M10-01` | Ingest eligible completed defense | `EXAMINER_COMMITTEE` | M08 `DefenseRecord` `COMPLETED`; valid `SUBMITTED` grades | Open `/dashboard/examiner/results` -> click **Ingest Submitted Grades** | `DRAFT` results created (`1` per student) | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-02` | Validate & finalize valid grade | `EXAMINER_COMMITTEE` | `DRAFT` result with valid `30/30/20/20` marks | Open detail -> **Validate** -> **Finalize** | Status `FINALIZED`; server `totalMark` calculated | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-03` | Reject incomplete defense | `EXAMINER_COMMITTEE` | M08 `DefenseRecord` `IN_PROGRESS` | Trigger `/ingest` for incomplete defense | `created = 0`, `skipped >= 1` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-04` | Skip unsubmitted (`DRAFT`) grade | `EXAMINER_COMMITTEE` | Completed defense with `Grade.status = DRAFT` | Trigger `/ingest` for defense | `DRAFT` grade skipped (`created = 0`) | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-05` | Reject invalid component mark | `EXAMINER_COMMITTEE` | `DRAFT` result | Attempt `/individual-mark` out of `0..20` | Rejected with `400` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-06` | Deny missing examiner assignment | `EXAMINER_COMMITTEE` | `DefenseRecord.examinerId = null` | Request `/ingest` for defense | Denied `403 FORBIDDEN` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-07` | Deny unassigned examiner | `EXAMINER_COMMITTEE` | Defense assigned to another examiner | Attempt `GET`/`PATCH`/`POST` on defense | Denied `403 FORBIDDEN` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-08` | Idempotent duplicate ingestion | `EXAMINER_COMMITTEE` | Defense already ingested | Re-run **Ingest Submitted Grades** | `created = 0`, `alreadyExists >= 1`; marks preserved | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-09` | Student empty state when unpublished | `STUDENT` | Student has only `DRAFT`/`FINALIZED` results | Open `/dashboard/student/results` | Empty state shown; `GET /me` returns `[]` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-10` | Student views own `PUBLISHED` result | `STUDENT` | Student has `PUBLISHED` result | Open `/dashboard/student/results` | Shows own breakdown & total without internal IDs | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-11` | Deny student cross-student/IDOR access | `STUDENT` | Student B has result | Call `/me?studentId=<B>` or `/results/<B_id>` | Rejected `400` / `403` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-12` | Concurrent finalization safety | `EXAMINER_COMMITTEE` | `DRAFT` result at `version = 2` | Submit two concurrent `POST /:id/finalize` | One `200`, one `409 CONFLICT` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-13` | Result history & audit trail | `DEPARTMENT_HEAD` | Result ingested, edited, finalized | Inspect **View history** | Ordered `CREATED -> DRAFT_UPDATED -> FINALIZED` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-14` | Hide `DRAFT`/`FINALIZED` from student | `STUDENT` | Student has `DRAFT` & `FINALIZED` rows | Call `/me` and `/:draftId` | `/me` excludes unpublished; `/:draftId` `403` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |
| `DAT-M10-15` | Department Head publication & immutability | `DEPARTMENT_HEAD` / `EXAMINER_COMMITTEE` | `FINALIZED` result | `DEPARTMENT_HEAD` publishes; `EXAMINER_COMMITTEE` attempts publish | `DEPARTMENT_HEAD` `200 PUBLISHED` (immutable); `EXAMINER_COMMITTEE` `403` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` | `PENDING` |

## 2. Formal Departmental Sign-Off

| Role | Name | Decision (`APPROVED` / `REJECTED`) | Date | Signature |
| --- | --- | --- | --- | --- |
| Department Head | ______________________ | `PENDING` | __________ | ______________________ |
| Academic Admin / Coordinator | ______________________ | `PENDING` | __________ | ______________________ |
| Examiner Committee Representative | ______________________ | `PENDING` | __________ | ______________________ |
