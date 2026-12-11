# Module 10 — Grade Calculation & Result Publication: Integration Contract

**Document ID:** `M10-INT-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 1 — Technical Design (Draft)

---

## 1. Integration Overview

```mermaid
flowchart LR
    M01["M01: Identity & Access<br/>(Implemented)"] -->|User, Role, AuditLog| M10["M10: Grade Calculation<br/>& Result Publication"]
    M02["M02: Academic Admin<br/>& Group Mgmt"] -->|AcademicCycle, Group, Student| M10
    M07["M07: Advisor Supervision"] -.->|Weekly Eval (UD-M10-03)| M10
    M08["M08: Final Defense<br/>& Examiner Grading"] -->|Defense Marks & Status| M10
    M10 -->|Published Result Version| M09["M09: Appeal Management"]
    M09 -->|Approved Appeal Revision| M10
    M10 -->|Publication Event| M11["M11: Notifications"]
    M10 -->|Authorized Result Queries| M12["M12: Reporting & Dashboard"]
```

---

## 2. Dependency Matrix

| Module | Owner | Direction | Readiness | Blocking Decisions |
| --- | --- | --- | --- | --- |
| **M01** — Identity & Access | Leta Kasahun | Upstream | **Implemented** (`apps/api/src/modules/identity-access-mngt`) | None |
| **M02** — Academic Admin & Groups | Kalkidan Tamene | Upstream | Not yet implemented | `UD-M10-01`, `UD-M10-11` |
| **M07** — Advisor Supervision | Henok Kebede | Upstream (Conditional) | Not yet implemented | `UD-M10-03` |
| **M08** — Final Defense & Grading | Habtamu Shewamene | Upstream (Primary) | Not yet implemented | `UD-M10-01`, `UD-M10-04`, `UD-M10-08` |
| **M09** — Appeal Management | Mahlet Abebe | Bidirectional | Not yet implemented | `UD-M10-10` |
| **M11** — Notifications | TBD | Downstream | Not yet implemented | None (async/best-effort) |
| **M12** — Reporting & Dashboard | Mahlet Alemu | Downstream | Not yet implemented | `UD-M10-12` |

---

## 3. Primary Upstream Contract: Module 8 (Final Defense & Examiner Grading)

- **Owner:** Habtamu Shewamene
- **Purpose:** Provide defense evaluation records and component marks to Module 10 for validation, total calculation, finalization, and publication.
- **Data Ownership:** M08 owns defense scheduling, examiner assignments, and primary entry of Documentation, Implementation, and Proposal marks. Ownership of Individual (20) mark entry is subject to `UD-M10-04`.
- **Interface Responsibility:** M10 reads M08 grading records via a service/repository contract; M10 never duplicates M08's defense scheduling or examiner assignment tables.
- **Authorization:** Only `EXAMINER_COMMITTEE` (assigned to the defense) or `DEPARTMENT_HEAD` may trigger calculation/finalization.
- **Error Handling:** Missing defense record → `404 Not Found`; incomplete marks → `400 Bad Request` (`VALIDATION_ERROR`).

### 3.1 Proposed M08 → M10 Grading Data Contract (Draft)

> **Note:** Field names below are proposed until M08's Prisma schema is finalized.

```typescript
export interface M08DefenseGradeInput {
  defenseRecordId: string;       // UUID of the defense evaluation record
  academicCycleId: string;       // UUID of the academic cycle (M02)
  projectId: string;             // UUID of the project
  groupId: string;               // UUID of the project group (M02)
  studentId: string;             // UUID of the student (M01/M02)
  examinerId: string;            // UUID of the primary/submitting examiner (M01)
  documentationMark: number;     // 0..30
  implementationMark: number;    // 0..30
  proposalMark: number;          // 0..20
  individualMark: number | null; // 0..20 (nullable if entered in M10 per UD-M10-04)
  gradeVersion: number;          // Optimistic concurrency version
  gradingStatus: "DRAFT" | "SUBMITTED";
  createdAt: string;             // ISO 8601
  updatedAt: string;             // ISO 8601
}
```

---

## 4. Upstream Contracts: M01, M02, M07

### 4.1 M01 — Identity & Access Management (Implemented)
- **Owner:** Leta Kasahun
- **Required Data:** `User` (`id`, `firstName`, `lastName`, `username`, `studentId`, `role`, `isActive`), `AuditLog`.
- **Integration:** Uses existing `authenticate` and `authorize` middlewares (`apps/api/src/middlewares/`) and `UserRole` enum.

### 4.2 M02 — Academic Administration & Group Management
- **Owner:** Kalkidan Tamene
- **Required Data:** `AcademicCycle` (`id`, `name`, `isActive`), `ProjectGroup` (`id`, `name`, `academicCycleId`), `GroupMember` (`groupId`, `studentId`).
- **Error Handling:** If a student is not a member of the group, return `403 Forbidden` or `404 Not Found`.

### 4.3 M07 — Advisor Supervision & Weekly Evaluation
- **Owner:** Henok Kebede
- **Purpose:** Conditional. Only required if `UD-M10-03` confirms weekly evaluations contribute to final marks. Otherwise, M10 has no runtime dependency on M07.

---

## 5. Downstream Contracts: M09, M11, M12

### 5.1 M09 — Appeal Management (Handoff & Revision)
- **Owner:** Mahlet Abebe
- **Purpose:** Students appeal `PUBLISHED` results; M09 references a specific `resultId` and `resultVersion`.
- **Handoff Contract (M10 → M09):**

```typescript
export interface M10PublishedResultSummary {
  resultId: string;
  resultVersion: number;
  studentId: string;
  projectId: string;
  academicCycleId: string;
  documentationMark: number;
  implementationMark: number;
  proposalMark: number;
  individualMark: number;
  totalMark: number;
  publishedAt: string;
}
```

- **Revision Contract (M09 → M10):** When an appeal is approved, M09 invokes an internal M10 service method `applyAppealRevision(resultId, expectedVersion, revisedMarks, appealId, reviewerId)` which preserves the original result snapshot, increments `resultVersion`, and logs an `APPEAL_REVISED` audit entry.

### 5.2 M11 — Notification & Announcement Management
- **Purpose:** Notify affected student(s) when a result transitions to `PUBLISHED`.
- **Contract:**

```typescript
export interface M10ResultPublishedEvent {
  eventType: "RESULT_PUBLISHED";
  resultId: string;
  studentId: string;
  academicCycleId: string;
  publishedAt: string;
}
```
- **Error Handling:** Notification delivery failure must not roll back result publication (log error and retry/queue).

### 5.3 M12 — Reporting & Dashboard Management
- **Owner:** Mahlet Alemu
- **Purpose:** Provide read-only, role-authorized result summaries (e.g., pass/fail counts, average totals, cycle publication status) without exposing unpublished student marks to unauthorized roles.
