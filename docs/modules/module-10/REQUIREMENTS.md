# Module 10 — Grade Calculation & Result Publication: Requirements Specification

**Document ID:** `M10-REQ-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Developer:** Habtamu Befekadu  
**Branch:** `feature/grade-calculation-result-publication`  
**Status:** Phase 1 — Requirements Analysis & Technical Design (Draft)  
**Baseline:** `docs/Final_Year_Project_Management_System_Requirements.pdf` (Section 5.9, UC-24, UC-25, BR-15, BR-17, BR-18, Appendix A, Appendix B) and current repository implementation (`apps/api`, `apps/web`).

---

## 1. Module Overview

Module 10 (**Grade Calculation & Result Publication**) is responsible for validating final project grading components, authoritatively calculating total project marks out of 100, managing the finalization and publication lifecycle of results, providing published results to students, preserving grading and publication audit history, and exposing published result contracts to downstream modules (Module 9 — Appeal Management, Module 11 — Notification & Announcement Management, and Module 12 — Reporting & Dashboard Management).

### 1.1 Official Grading Structure (Appendix A)

| Component | Maximum Mark | Responsible Process |
| --- | ---: | --- |
| Documentation | 30 | Examiner Committee evaluates during final project examination (M08) |
| Implementation | 30 | Examiner Committee evaluates during final project examination (M08) |
| Proposal | 20 | Examiner Committee enters final component mark (distinct from Proposal Committee early review) |
| Individual | 20 | Individual student mark; ownership/entry subject to M08/M10 agreement |
| **Total** | **100** | **System (Module 10) calculates and validates the total** |

> **Architectural Rule:** The backend (`apps/api`) is the sole authoritative source for grade calculation and validation. Frontend (`apps/web`) calculations are strictly for interactive preview purposes.

---

## 2. Module Objectives

1. **Authoritative Grade Calculation:** Automatically compute `totalMark = documentationMark + implementationMark + proposalMark + individualMark` on the server and enforce `0 <= totalMark <= 100`.
2. **Component Validation:** Enforce component bounds (`0–30` for Documentation and Implementation; `0–20` for Proposal and Individual), numeric validity, and completeness before finalization.
3. **Controlled Result Lifecycle:** Enforce a strict `DRAFT → FINALIZED → PUBLISHED` state machine preventing premature publication, duplicate finalization/publication, and unauthorized edits to finalized/published records.
4. **Student Result Visibility:** Allow authenticated students to view only their own `PUBLISHED` results, while protecting `DRAFT` and `FINALIZED` results from student access.
5. **Auditability & Appeal Readiness:** Preserve immutable grading/publication history and expose identifiable published result versions to Module 9 for post-defense appeals.
6. **Cross-Module Integration:** Provide clean contracts for M08 (upstream grading), M09 (appeals), M11 (publication notifications), and M12 (reporting).

---

## 3. Scope and Exclusions

### 3.1 In Scope
- Supporting the Individual 20-mark component (subject to M08 ownership agreement).
- Validating grading components and component maximums.
- Server-authoritative automatic calculation of total project marks.
- Result finalization (`DRAFT → FINALIZED`) and result publication (`FINALIZED → PUBLISHED`).
- Student result viewing (own published results only).
- Grading and publication audit history.
- Providing published results to M09 (Appeals), authorized result data to M12 (Reporting), and triggering M11 (Notifications) on publication.

### 3.2 Out of Scope (Owned by Other Modules)
- **M01 (Identity & Access Management):** User authentication, JWT/cookie management, user CRUD, role assignment (`apps/api/src/modules/identity-access-mngt` — already implemented).
- **M02 (Academic Administration & Group Management):** Academic cycles, departments, project groups, group membership.
- **M07 (Advisor Supervision & Weekly Evaluation):** Weekly advisor evaluations (unless department confirms they contribute to final marks — see `UD-M10-03`).
- **M08 (Final Defense & Examiner Grading Workflow):** Defense scheduling, examiner committee assignment, primary entry of Documentation/Implementation/Proposal marks.
- **M09 (Appeal Management):** Appeal submission, appeal review workflow, appeal outcome decisions.
- **M11 (Notification & Announcement Management):** Notification delivery channels and persistence.
- **M12 (Reporting & Dashboard Management):** Analytics aggregation and export formatting.

---

## 4. Stakeholders and System Actors

| Actor / Role (`UserRole` enum) | Relationship to Module 10 |
| --- | --- |
| `EXAMINER_COMMITTEE` | Views assigned defense grading records, previews calculated totals, initiates/confirms result finalization (subject to `UD-M10-06`). |
| `DEPARTMENT_HEAD` | Oversees department results, publishes finalized results (subject to `UD-M10-07`), views result history and department-wide results. |
| `STUDENT` | Views own `PUBLISHED` result breakdown and total mark; cannot view `DRAFT` or `FINALIZED` results or other students' results. |
| `ADVISOR` | Read-only access to advisee group published results (if authorized by department policy). |
| `PROPOSAL_COMMITTEE` | No direct access to Module 10 final grading or publication. |
| `SUPER_ADMIN` | System administration only (M01); **must not** receive academic grading, finalization, or publication permissions. |

---

## 5. Functional Requirements

| ID | Requirement | Priority | Traceability |
| --- | --- | --- | --- |
| `FR-M10-01` | The system shall validate that `documentationMark` is a valid number between `0` and `30` inclusive. | Must Have | Sec 5.9, Appendix A, UC-24 |
| `FR-M10-02` | The system shall validate that `implementationMark` is a valid number between `0` and `30` inclusive. | Must Have | Sec 5.9, Appendix A, UC-24 |
| `FR-M10-03` | The system shall validate that `proposalMark` is a valid number between `0` and `20` inclusive. | Must Have | Sec 5.9, Appendix A, UC-24 |
| `FR-M10-04` | The system shall validate that `individualMark` is a valid number between `0` and `20` inclusive (subject to M08 ownership agreement). | Must Have | Sec 5.9, Appendix A, UC-24 |
| `FR-M10-05` | The system shall automatically calculate `totalMark` on the backend as the sum of the four components (`0` to `100` inclusive) and ignore any client-supplied total. | Must Have | Sec 5.9, BR-15 |
| `FR-M10-06` | The system shall accept `0` as a valid mark for any component and `0` as a valid total. | Must Have | Sec 5.9 |
| `FR-M10-07` | The system shall reject missing, `null`, `NaN`, `Infinity`, or non-numeric component values during validation and finalization. | Must Have | Sec 5.9, UC-24 |
| `FR-M10-08` | The system shall support a preview/validation endpoint that returns calculated totals and validation errors without mutating persisted state. | Should Have | UC-24 |
| `FR-M10-09` | The system shall allow authorized users to finalize a complete, valid `DRAFT` result, transitioning it to `FINALIZED` with actor ID and timestamp. | Must Have | UC-24, Appendix B |
| `FR-M10-10` | The system shall prevent duplicate finalization of an already `FINALIZED` or `PUBLISHED` result. | Must Have | BR-17 |
| `FR-M10-11` | The system shall prevent direct modification of component marks once a result is `FINALIZED` or `PUBLISHED` (except via authorized appeal revision). | Must Have | BR-17, BR-18 |
| `FR-M10-12` | The system shall allow authorized users to publish a `FINALIZED` result, transitioning it to `PUBLISHED` with actor ID, timestamp, and version identifier. | Must Have | Sec 5.9, UC-25 |
| `FR-M10-13` | The system shall prevent publication of `DRAFT` (unfinalized) results and prevent duplicate publication of already `PUBLISHED` results. | Must Have | Sec 5.9, UC-25 |
| `FR-M10-14` | The system shall allow an authenticated `STUDENT` to view only their own `PUBLISHED` result, including component breakdown and total. | Must Have | Sec 5.9, BR-17 |
| `FR-M10-15` | The system shall record an immutable audit history entry for every calculation/finalization, publication, and authorized appeal revision. | Must Have | BR-17, BR-18 |
| `FR-M10-16` | The system shall expose published result records (with version ID) to Module 9 for post-defense appeals and accept authorized appeal corrections as new revisions preserving original marks. | Must Have | Sec 5.10, BR-18 |
| `FR-M10-17` | The system shall emit a publication event/payload to Module 11 upon result publication to notify affected students. | Should Have | Sec 5.11 |
| `FR-M10-18` | The system shall provide authorized result query interfaces to Module 12 for reporting and dashboards. | Should Have | Sec 5.12 |

---

## 6. Non-Functional Requirements

| ID | Category | Requirement |
| --- | --- | --- |
| `NFR-M10-01` | **Security** | All endpoints must require HTTP-only JWT authentication (`authenticate`) and role/assignment-based authorization (`authorize`). |
| `NFR-M10-02` | **Data Integrity** | Finalization and publication must execute within atomic Prisma database transactions (`prisma.$transaction`) with optimistic/pessimistic concurrency control. |
| `NFR-M10-03` | **Auditability** | Every state transition (`FINALIZED`, `PUBLISHED`, `APPEAL_REVISED`) must be logged in `AuditLog` and/or `ResultHistory` with actor, timestamp, and before/after values. |
| `NFR-M10-04` | **Performance** | Grade calculation and single-result retrieval must respond within `< 200ms` under normal load; paginated result lists within `< 500ms`. |
| `NFR-M10-05` | **Usability & UI** | Frontend must adhere to `AGENTS.md` theme (`#48B5E8`, `#3A5578`, `#F2F2F2`, sharp `0px` edges) and mobile-first responsive grids. |
| `NFR-M10-06` | **Type Safety** | Backend and frontend must pass TypeScript `strict`, `exactOptionalPropertyTypes`, and `noUncheckedIndexedAccess` with zero `any` usage. |

---

## 7. Preconditions and Postconditions

### 7.1 Result Finalization (UC-24)
- **Preconditions:** User is authenticated and authorized; defense record exists in M08; all four component marks are present and within valid bounds (`0–30`, `0–30`, `0–20`, `0–20`); current result status is `DRAFT` (or uncreated).
- **Postconditions:** `totalMark` is calculated and persisted; status becomes `FINALIZED`; `finalizedById` and `finalizedAt` are recorded; audit history entry is created.

### 7.2 Result Publication (UC-25)
- **Preconditions:** User is authenticated and authorized; result exists and is in `FINALIZED` state.
- **Postconditions:** Status becomes `PUBLISHED`; `publishedById`, `publishedAt`, and `resultVersion` are recorded; audit history entry is created; M11 notification is triggered; result becomes visible to the owning `STUDENT` and available to M09.

---

## 8. Main, Alternative, and Exceptional Workflows

### 8.1 Main Workflow: Grade Calculation → Finalization → Publication → Student View
1. Examiner Committee enters component marks in M08 (and/or Individual mark per `UD-M10-04`).
2. Authorized user opens Module 10 workspace, selects a grading record, and views the server-validated grade breakdown.
3. User clicks **Finalize Result** and confirms in the dialog.
4. Backend validates all 4 components, computes `totalMark`, transitions status to `FINALIZED`, and writes audit history.
5. Department Head (or authorized publisher per `UD-M10-07`) reviews finalized results, clicks **Publish Result**, and confirms.
6. Backend transitions status to `PUBLISHED`, records publication metadata, writes audit history, and notifies M11.
7. Student logs in, navigates to **My Results**, and views their published component marks and total.

### 8.2 Alternative & Exceptional Workflows
- **A1 — Incomplete or Out-of-Range Marks:** Backend returns `400 Bad Request` (`VALIDATION_ERROR`) with field-level errors; state remains `DRAFT`.
- **A2 — Duplicate Finalization / Publication:** Backend returns `409 Conflict` (`CONFLICT`); no duplicate history or notification is created.
- **A3 — Student Attempts to View Unpublished Result:** Backend returns `404 Not Found` or `403 Forbidden` (without leaking unpublished marks).
- **A4 — Concurrent Update During Finalization:** Optimistic concurrency check (`version` mismatch) returns `409 Conflict` prompting user to refresh.

---

## 9. Dependencies and Constraints

- **Upstream:** M01 (Auth/Users — implemented), M02 (Academic Cycles/Groups — not yet implemented), M08 (Final Defense & Grading — not yet implemented).
- **Downstream:** M09 (Appeals), M11 (Notifications), M12 (Reporting).
- **Constraints:** Cannot modify `schema.prisma` or implement production code in Phase 1.

---

## 10. Acceptance Criteria

1. All 4 components validate strictly against their maximums (`30, 30, 20, 20`) and `0` is accepted.
2. Backend always computes `totalMark` and ignores any client-submitted total.
3. `DRAFT → FINALIZED → PUBLISHED` transitions are enforced atomically; backward or skipped transitions fail with `409`.
4. Students can only view their own `PUBLISHED` results.
5. All state changes produce immutable audit records.

---

## 11. Unresolved Departmental Decisions

The following policies require formal departmental/cross-module confirmation before Phase 2/3 implementation:

| ID | Uncertainty | Stakeholder | Affected Reqs | Impact | Blocking? |
| --- | --- | --- | --- | --- | --- |
| `UD-M10-01` | Are Documentation, Implementation, and Proposal marks shared group marks or per-student? | Dept Head / M08 | `FR-M10-01..04` | Determines whether result records are group-level + individual or fully per-student. | Yes (DB/API) |
| `UD-M10-02` | What is the rubric for the Individual 20-mark component? | Dept Head / M08 | `FR-M10-04` | Affects UI breakdown labels and validation notes. | No (UI only) |
| `UD-M10-03` | Do weekly advisor evaluations (M07) contribute to final marks? | Dept Head / M07 | `FR-M10-05` | Could add a weighted input or remain informational. | Yes (Calc) |
| `UD-M10-04` | Which module (M08 or M10) owns Individual mark entry and persistence? | M08 & M10 Devs | `FR-M10-04` | Determines whether M10 has an input form for Individual marks or reads all 4 from M08. | Yes (API/UI) |
| `UD-M10-05` | Are decimal marks (e.g., `27.5`) allowed, and what precision? | Dept Head | `FR-M10-01..05` | Determines `Int` vs `Decimal(5,2)` in Prisma and Zod schema. | Yes (DB/Zod) |
| `UD-M10-06` | Who is authorized to finalize results (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`, or both)? | Dept Head | `FR-M10-09` | Determines RBAC middleware on `/finalize`. | Yes (RBAC) |
| `UD-M10-07` | Who is authorized to publish results (`DEPARTMENT_HEAD` only, or also `EXAMINER_COMMITTEE`)? | Dept Head | `FR-M10-12` | Determines RBAC middleware on `/publish`. | Yes (RBAC) |
| `UD-M10-08` | Do multiple examiners submit independent marks that are averaged, or one consensus mark? | Dept Head / M08 | `FR-M10-05` | Determines whether M10 aggregates multiple examiner rows or reads one record. | Yes (M08) |
| `UD-M10-09` | Does publication occur per student, per group, or per academic cycle? | Dept Head | `FR-M10-12` | Determines batch vs single-record publication endpoints. | No (can support both) |
| `UD-M10-10` | How do authorized appeal corrections (M09) affect published results? | Dept Head / M09 | `FR-M10-16` | Determines revision versioning and re-publication flow. | Yes (M09) |
| `UD-M10-11` | What happens if group membership changes after defense? | Dept Head / M02 | `FR-M10-14` | Determines whether results snapshot student membership at defense time. | No |
| `UD-M10-12` | Are passing thresholds, letter grades (A–F), or rounding rules required? | Dept Head | `FR-M10-05` | Determines whether `letterGrade` / `passed` fields are computed. | No |
