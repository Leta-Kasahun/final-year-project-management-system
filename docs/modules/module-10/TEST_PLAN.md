# Module 10 — Grade Calculation & Result Publication: Test Plan

**Document ID:** `M10-TEST-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 4.7 — Cross-Module Acceptance Executed (`TC-M10-15..18`, `TC-M10-26`, `TC-M10-27` Deferred Pending `UD-M10-07` & M11)

> **Note:** Unit, API, security, PostgreSQL integration, and cross-module E2E acceptance tests (Scenarios A–F; see [`PHASE_4_PART_7.md`](PHASE_4_PART_7.md)) have been executed. Publication workflow cases (`TC-M10-15..18`) and M11 notifications (`TC-M10-27`) remain deferred while `UD-M10-07` is unresolved.

---

## 1. Testing Strategy & Scope

- **Unit Tests:** Pure calculation, component range validation (`0–30`, `0–30`, `0–20`, `0–20`), zero handling, invalid numeric rejection, state transition guards.
- **API Integration Tests:** Express endpoints with Supertest, Zod validation, `authenticate`/`authorize` RBAC, `400/401/403/404/409` responses.
- **Database Integration Tests:** Prisma `$transaction`, optimistic locking (`version`), unique constraints, `ResultHistory` creation.
- **Frontend Component & E2E Tests:** `GradeBreakdownCard`, `FinalizeResultDialog`, `PublishResultDialog`, `StudentResultCard`, responsive layouts, role-based access.
- **Security & Regression Tests:** IDOR checks, unpublished result protection, client-tampered total rejection.

---

## 2. Planned Test Cases

| Test ID | Req ID | Title | Priority | Expected Result |
| --- | --- | --- | --- | --- |
| `TC-M10-01` | `FR-M10-05` | Valid grade calculation | P0 | `26+27+18+17 = 88`, `200 OK` |
| `TC-M10-02` | `FR-M10-06` | All components equal to zero | P0 | `0+0+0+0 = 0`, accepted as valid |
| `TC-M10-03` | `FR-M10-01..05` | All components equal to maximums | P0 | `30+30+20+20 = 100`, accepted |
| `TC-M10-04` | `FR-M10-01` | Documentation exceeds 30 (`31`) | P0 | `400 VALIDATION_ERROR` |
| `TC-M10-05` | `FR-M10-02` | Implementation exceeds 30 (`30.5`) | P0 | `400 VALIDATION_ERROR` |
| `TC-M10-06` | `FR-M10-03` | Proposal exceeds 20 (`21`) | P0 | `400 VALIDATION_ERROR` |
| `TC-M10-07` | `FR-M10-04` | Individual exceeds 20 (`25`) | P0 | `400 VALIDATION_ERROR` |
| `TC-M10-08` | `FR-M10-01..04` | Negative marks (`-1`) | P0 | `400 VALIDATION_ERROR` |
| `TC-M10-09` | `FR-M10-07` | Missing grading components (`null`/`undefined`) | P0 | `400 VALIDATION_ERROR` |
| `TC-M10-10` | `FR-M10-07` | Invalid numeric values (`NaN`, `"abc"`, `Infinity`) | P0 | `400 VALIDATION_ERROR` |
| `TC-M10-11` | `FR-M10-05` | Client-manipulated total (`totalMark: 100` with `10+10+10+10`) | P0 | Server ignores `100`, persists `40` |
| `TC-M10-12` | `FR-M10-09` | Successful finalization (`DRAFT → FINALIZED`) | P0 | Status `FINALIZED`, `finalizedAt` & history recorded |
| `TC-M10-13` | `FR-M10-07` | Incomplete grade finalization | P0 | `400 VALIDATION_ERROR`, stays `DRAFT` |
| `TC-M10-14` | `FR-M10-10` | Duplicate finalization | P0 | `409 CONFLICT` |
| `TC-M10-15` | `FR-M10-12` | Successful publication (`FINALIZED → PUBLISHED`) | P0 | Status `PUBLISHED`, `publishedAt` & history recorded |
| `TC-M10-16` | `FR-M10-13` | Publication before finalization (`DRAFT → PUBLISHED`) | P0 | `409 CONFLICT` |
| `TC-M10-17` | `FR-M10-13` | Duplicate publication | P0 | `409 CONFLICT` |
| `TC-M10-18` | `NFR-M10-02` | Concurrent publication requests | P1 | One succeeds (`200`), second gets `409 CONFLICT` |
| `TC-M10-19` | `NFR-M10-02` | Grade changes during finalization (version mismatch) | P1 | `409 CONFLICT` |
| `TC-M10-20` | `NFR-M10-01` | Unauthorized publication (`STUDENT` or `SUPER_ADMIN`) | P0 | `403 FORBIDDEN` |
| `TC-M10-21` | `FR-M10-14` | Student viewing their published result | P0 | `200 OK` with own published breakdown |
| `TC-M10-22` | `FR-M10-14` | Student attempting to view another student's result | P0 | `400 VALIDATION_ERROR` (`?studentId`) / `403 FORBIDDEN` (`/:id`) |
| `TC-M10-23` | `FR-M10-14` | Student attempting to view unpublished (`DRAFT`/`FINALIZED`) result | P0 | Excluded from `/me`; `403 FORBIDDEN` on direct `/:id` |
| `TC-M10-24` | `FR-M10-11` | Unauthorized changes to finalized grades | P0 | `409 CONFLICT` |
| `TC-M10-25` | `FR-M10-15` | Grading history retrieval | P1 | Chronological `ResultHistory` list returned |
| `TC-M10-26` | `FR-M10-16` | Authorized appeal correction preserving original results | P1 | New `resultVersion`, original snapshot preserved |
| `TC-M10-27` | `FR-M10-17` | Notification integration on publication | P1 | Deferred — M11 not yet implemented and `/publish` blocked (`UD-M10-07`) |
| `TC-M10-28` | `NFR-M10-02` | API and database failure handling | P1 | Clean `500 INTERNAL_ERROR`, no partial writes |
| `TC-M10-29` | `M08 → M10` | Completed defense single/multi-student ingestion | P0 | One `DRAFT` `FinalResult` per eligible submitted `Grade` with `CREATED` history & `AuditLog` |
| `TC-M10-30` | `M08 → M10` | Ineligible defense/grade/component filtering | P0 | `IN_PROGRESS` defense, `DRAFT` grade, missing/invalid components, mismatched/inactive IDs skipped safely |
| `TC-M10-31` | `NFR-M10-02` | Duplicate & concurrent ingestion idempotency | P0 | `P2002` safely resolves to `ALREADY_EXISTS`; existing `DRAFT`/`FINALIZED` marks & versions untouched |
| `TC-M10-32` | `NFR-M10-01` | Fail-closed examiner & role ingestion RBAC | P0 | `DefenseRecord.examinerId !== req.user.id`, `DEPARTMENT_HEAD`, `STUDENT`, `SUPER_ADMIN` denied (`403`) |
| `TC-M10-33` | `NFR-M10-02` | Partial batch failure isolation | P1 | One student's conflict/failure does not corrupt unrelated eligible students |
| `TC-M10-34` | `UD-M10-07` | Withheld `/publish` endpoint enforcement | P0 | `POST /api/v1/results/:resultId/publish` returns `404` while `UD-M10-07` is unresolved |

---

## 3. Requirements Traceability Matrix

| Req ID | Business Rules | Endpoint(s) | Test Cases |
| --- | --- | --- | --- |
| `FR-M10-01..04` | `BR-M10-01..04`, `BR-M10-09` | `POST /preview`, `POST /:defenseRecordId/finalize` | `TC-M10-03..08` |
| `FR-M10-05..07` | `BR-M10-05..08`, `BR-M10-10..11` | `POST /preview`, `POST /:defenseRecordId/finalize` | `TC-M10-01..02`, `TC-M10-09..11` |
| `FR-M10-09..11` | `BR-M10-12..13`, `BR-M10-16..18` | `POST /:defenseRecordId/finalize` | `TC-M10-12..14`, `TC-M10-19`, `TC-M10-24` |
| `FR-M10-12..13` | `BR-M10-14`, `BR-M10-16..17` | `POST /:id/publish` | `TC-M10-15..18`, `TC-M10-20` |
| `FR-M10-14` | `BR-M10-15` | `GET /me` | `TC-M10-21..23` |
| `FR-M10-15..16` | `BR-M10-19..20` | `GET /:id/history` | `TC-M10-25..26` |
| `FR-M10-17` | — | `POST /:id/publish` | `TC-M10-27` |
| `M08 → M10` | `BR-M10-01..11`, `BR-M10-20` | `POST /api/v1/results/ingest` | `TC-M10-29..33` |
