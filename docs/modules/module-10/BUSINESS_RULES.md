# Module 10 — Grade Calculation & Result Publication: Business Rules

**Document ID:** `M10-BR-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 1 — Technical Design (Draft)

> **Distinction:** Rules marked **[Official]** trace directly to `docs/Final_Year_Project_Management_System_Requirements.pdf` (Section 5.9, UC-24, UC-25, BR-15, BR-17, BR-18, Appendix A). Rules marked **[Proposed]** are technical/architectural rules proposed for Module 10.

---

## 1. Grading & Validation Business Rules

| Rule ID | Origin | Rule Statement | Enforcement |
| --- | --- | --- | --- |
| `BR-M10-01` | **[Official]** | **Documentation Mark Range:** `documentationMark` must be a finite number `>= 0` and `<= 30`. | Zod + Service |
| `BR-M10-02` | **[Official]** | **Implementation Mark Range:** `implementationMark` must be a finite number `>= 0` and `<= 30`. | Zod + Service |
| `BR-M10-03` | **[Official]** | **Proposal Mark Range:** `proposalMark` must be a finite number `>= 0` and `<= 20`. | Zod + Service |
| `BR-M10-04` | **[Official]** | **Individual Mark Range:** `individualMark` must be a finite number `>= 0` and `<= 20`. | Zod + Service |
| `BR-M10-05` | **[Official]** | **Automatic Total Calculation:** `totalMark` is always computed server-side as `documentationMark + implementationMark + proposalMark + individualMark`. Client-submitted totals are ignored. | Service |
| `BR-M10-06` | **[Official]** | **Total Mark Range:** `totalMark` must be `>= 0` and `<= 100`. | Service |
| `BR-M10-07` | **[Proposed]** | **Zero Marks Valid:** `0` is a valid numeric mark for any individual component and for `totalMark` (must not be treated as falsy/missing). | Zod + Service |
| `BR-M10-08` | **[Proposed]** | **Missing Components:** `null`, `undefined`, or omitted component marks are rejected during finalization. | Zod + Service |
| `BR-M10-09` | **[Proposed]** | **Negative & Excessive Marks:** Any mark `< 0` or `> componentMax` is rejected with `400 Bad Request` (`VALIDATION_ERROR`). | Zod + Service |
| `BR-M10-10` | **[Proposed]** | **Invalid Numeric Values:** `NaN`, `Infinity`, `-Infinity`, strings, or booleans are rejected with `400 Bad Request`. | Zod |
| `BR-M10-11` | **[Proposed]** | **Grade Completeness:** A result cannot be finalized unless all four components are present and valid. | Service |

---

## 2. Lifecycle, Publication & Integrity Business Rules

| Rule ID | Origin | Rule Statement | Enforcement |
| --- | --- | --- | --- |
| `BR-M10-12` | **[Proposed]** | **Result Lifecycle:** Every result follows `DRAFT → FINALIZED → PUBLISHED`. Validation is a stateless operation, not a persistent status. | Service + DB |
| `BR-M10-13` | **[Official]** | **Result Finalization:** Finalizing a `DRAFT` result locks component marks, computes `totalMark`, sets status to `FINALIZED`, and records `finalizedById` and `finalizedAt`. | Service + DB |
| `BR-M10-14` | **[Official]** | **Result Publication:** Publishing a `FINALIZED` result sets status to `PUBLISHED`, records `publishedById` and `publishedAt`, and makes the result visible to the student. | Service + DB |
| `BR-M10-15` | **[Official]** | **Student Result Visibility:** Students may only view `PUBLISHED` results belonging to themselves. `DRAFT` and `FINALIZED` results are strictly hidden from students. | Middleware + Service |
| `BR-M10-16` | **[Proposed]** | **Duplicate Operation Prevention:** Finalizing an already `FINALIZED`/`PUBLISHED` result or publishing an already `PUBLISHED` result must fail with `409 Conflict`. | Service + DB |
| `BR-M10-17` | **[Proposed]** | **Concurrent Grade Updates:** State transitions use atomic transactions with optimistic locking (`version` check) to prevent lost updates or race conditions. | Prisma `$transaction` |
| `BR-M10-18` | **[Official]** | **Protection of Finalized/Published Records:** Direct edits to component marks on `FINALIZED` or `PUBLISHED` records are forbidden (`409 Conflict`). | Service |
| `BR-M10-19` | **[Official]** | **Authorized Appeal Corrections:** Approved appeal changes (from M09) must preserve the original result and record the correction as a new revision/audit entry (`BR-18`). | Service + DB |
| `BR-M10-20` | **[Official]** | **Audit History Preservation:** Every finalization, publication, and appeal revision must create an immutable audit log entry (`BR-17`). | Service + DB |

---

## 3. Result Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Defense marks recorded (M08)
    DRAFT --> FINALIZED : Finalize Result (Validates & locks marks)
    FINALIZED --> PUBLISHED : Publish Result (Visible to Student & M09)
    PUBLISHED --> PUBLISHED : Authorized Appeal Revision (M09, new version)
```

### 3.1 State Transition Table

| Current State | Requested Action | Required Permission | Preconditions | Resulting State | Side Effects | Failure Conditions |
| --- | --- | --- | --- | --- | --- | --- |
| `DRAFT` | Validate / Preview | `EXAMINER_COMMITTEE` or `DEPARTMENT_HEAD` | Defense record exists | `DRAFT` (unchanged) | None (read-only) | `400` if invalid/missing marks; `404` if not found |
| `DRAFT` | Finalize | `TO CONFIRM` (`UD-M10-06`) | All 4 components present & valid; `version` matches | `FINALIZED` | Computes `totalMark`, sets `finalizedById`/`finalizedAt`, writes audit entry | `400` invalid marks; `403` unauthorized; `409` version mismatch |
| `FINALIZED` | Finalize | Any | — | `FINALIZED` (unchanged) | None | `409 Conflict` (Already finalized) |
| `FINALIZED` | Publish | `TO CONFIRM` (`UD-M10-07`, likely `DEPARTMENT_HEAD`) | Result is `FINALIZED`; `version` matches | `PUBLISHED` | Sets `publishedById`/`publishedAt`, writes audit entry, triggers M11 notification | `403` unauthorized; `409` version mismatch |
| `DRAFT` | Publish | Any | — | `DRAFT` (unchanged) | None | `409 Conflict` (Must finalize before publishing) |
| `PUBLISHED` | Publish | Any | — | `PUBLISHED` (unchanged) | None | `409 Conflict` (Already published) |
| `PUBLISHED` | Appeal Revision | System / M09 Authorized | Approved appeal from M09 | `PUBLISHED` (incremented `resultVersion`) | Preserves original snapshot, writes new revision & audit entry | `400` invalid marks; `403` unauthorized; `404` not found |
