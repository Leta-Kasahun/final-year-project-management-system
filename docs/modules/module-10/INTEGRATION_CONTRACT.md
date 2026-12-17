# Module 10 — Grade Calculation & Result Publication: Integration Contract

**Document ID:** `M10-INT-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 4.2 — PostgreSQL & Prisma Integration Implemented (`PrismaResultRepository` + `MockResultRepository`)

---

## 1. Integration Overview

```mermaid
flowchart LR
    M01["M01: Identity & Access<br/>(Implemented)"] -->|User, Role, AuditLog| M10["M10: Grade Calculation<br/>& Result Publication"]
    M02["M02: Academic Admin<br/>& Group Mgmt (Implemented)"] -->|AcademicCycle, ProjectGroup,<br/>Student, GroupMember| M10
    M07["M07: Advisor Supervision<br/>(Implemented)"] -.->|Weekly Eval (UD-M10-03)| M10
    M08["M08: Final Defense<br/>& Examiner Grading (Implemented)"] -->|DefenseRecord & Per-Student Grade| M10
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
| **M02** — Academic Admin & Groups | Kalkidan Tamene | Upstream | **Implemented** (`apps/api/src/modules/academic-administration`) | `UD-M10-11`, `UD-M10-13` |
| **M07** — Advisor Supervision | Henok Kebede | Upstream (Conditional) | **Implemented** (`apps/api/src/modules/advisor-supervision`) | `UD-M10-03` |
| **M08** — Final Defense & Grading | Habtamu Shewamene | Upstream (Primary) | **Implemented** (`apps/api/src/modules/final-defense-grading`) | `UD-M10-04`, `UD-M10-14`, `UD-M10-15` |
| **M09** — Appeal Management | Mahlet Abebe | Bidirectional | Not yet implemented | `UD-M10-10` |
| **M11** — Notifications | TBD | Downstream | Not yet implemented | None (async/best-effort) |
| **M12** — Reporting & Dashboard | Mahlet Alemu | Downstream | Not yet implemented | `UD-M10-12` |

---

## 3. Primary Upstream Contract: Module 8 (Final Defense & Examiner Grading)

- **Owner:** Habtamu Shewamene
- **Source of Truth:** `apps/api/prisma/schema.prisma` (`DefenseRecord`, `Grade`, `GradeComponent`) and `apps/api/src/modules/final-defense-grading/`.
- **Cardinality:** One `DefenseRecord` belongs to one `ProjectGroup` and contains **many** `Grade` records — one per student (`@@unique([defenseRecordId, studentId])` where `Grade.studentId` references `Student.id`).
- **Interface Responsibility:** `PrismaResultRepository` reads M08 `Grade`, `GradeComponent`, `DefenseRecord`, and `ProjectTitle` directly via Prisma relations and implements `IResultRepository` (`findUpstreamGradingRecordByGradeId`, `listUpstreamGradingRecordsByDefenseId`). `createModule10Repository` selects `MockResultRepository` only when `NODE_ENV === "development" && MODULE10_MOCK_MODE === true`, throws if `NODE_ENV === "production" && MODULE10_MOCK_MODE === true`, and uses `PrismaResultRepository` in all other environments.
- **Authorization:** Only assigned `EXAMINER_COMMITTEE` users (`DefenseRecord.examinerId === req.user.id`, fail-closed until `UD-M10-15` is resolved) or `DEPARTMENT_HEAD` may inspect/validate results; finalization authority remains subject to `UD-M10-06`.

### 3.1 Actual M08 Handoff vs. Aligned M10 Upstream Contract

M08's `defenseContractService` (`M08DefenseGradeInput[]`) omits `Grade.id`, `DefenseRecord.status`, `ProjectTitle.title`, `User.studentId`, and `studentName`. `PrismaResultRepository` resolves the aligned [`UpstreamGradingRecord`](file:///home/hab/Documents/projects/final%20project/final-year-project-management-system/apps/api/src/modules/grade-calculation-result-publication/types/integration.types.ts#L39-L58) directly from M08/M02/M01 Prisma relations without modifying M08:

```typescript
export type UpstreamGradingStatus = "DRAFT" | "SUBMITTED";
export type UpstreamDefenseStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface UpstreamGradingRecord {
  gradeId: string;                     // M08 Grade.id (primary upstream grade identity)
  defenseRecordId: string;             // M08 DefenseRecord.id (1:N parent defense)
  academicCycleId: string;             // M02 AcademicCycle.id (Grade.academicCycleId)
  groupId: string;                     // M02 ProjectGroup.id (Grade.groupId)
  approvedTitleId: string | null;      // M08 DefenseRecord.approvedTitleId (M03 ProjectTitle.id)
  projectTitle: string | null;         // M03 ProjectTitle.title
  studentProfileId: string;            // M02 Student.id (M08 Grade.studentId)
  studentUserId: string;               // M01 User.id (M02 Student.userId)
  universityStudentId: string | null;  // M01 User.studentId
  studentName: string;                 // M01 User firstName + lastName
  examinerId: string;                  // M01 User.id (M08 Grade.examinerId)
  documentationMark: number | null;    // GradeComponent DOCUMENTATION (0..30)
  implementationMark: number | null;   // GradeComponent IMPLEMENTATION (0..30)
  proposalMark: number | null;         // GradeComponent PROPOSAL (0..20)
  individualMark: number | null;       // GradeComponent INDIVIDUAL (0..20)
  gradeVersion: number;                // M08 Grade.gradeVersion
  sourceGradingStatus: UpstreamGradingStatus;
  defenseStatus: UpstreamDefenseStatus;
}
```

### 3.2 Examiner Assignment Contract

In database mode, `result.controller.ts` passes `req.user.id` directly (`DEV_EXAMINER_MAPPINGS` is strictly restricted to `isMockMode === true`), and `PrismaResultRepository` implements [`IExaminerAssignmentReader`](file:///home/hab/Documents/projects/final%20project/final-year-project-management-system/apps/api/src/modules/grade-calculation-result-publication/types/integration.types.ts#L20-L31):

- **Authenticated Actor Identity:** `req.user.id` (`User.id`).
- **M08 Assignment Sources:** `DefenseRecord.examinerId` (nullable `User.id`) and `Grade.examinerId` (non-null `User.id`).
- **Fail-Closed Scope Rule (`UD-M10-15`):** `isExaminerAssigned` requires `DefenseRecord.examinerId === examinerUserId` (non-null strict match). If `DefenseRecord.examinerId` is `null` or reassigned to another examiner, access is denied even if `Grade.examinerId` still references an earlier evaluator.

### 3.3 Finalization Readiness Preconditions

Both `validateFinalizationReadiness` and `finalizeResult` require:
1. Result exists and is in `DRAFT` status.
2. Upstream `UpstreamGradingRecord` found by `gradeId` (`result.gradeId`), with matching `gradeId` and `defenseRecordId`.
3. `upstream.defenseStatus === "COMPLETED"` (`DefenseRecord.status`).
4. `upstream.sourceGradingStatus === "SUBMITTED"` (`Grade.status`).
5. `upstream.gradeVersion === result.sourceGradeVersion`.
6. All 4 components (`documentation`, `implementation`, `proposal`, `individual`) are non-null, finite, and within `0..30`, `0..30`, `0..20`, `0..20`.

### 3.4 M08-to-M10 Draft Ingestion Contract (`POST /api/v1/results/ingest`)

- **Source Identity:** `Grade.id` (`FinalResult.gradeId @unique`). One completed `DefenseRecord` yields one `FinalResult` per eligible submitted `Grade`.
- **Eligibility Enforcement:** Requires `DefenseRecord.status === "COMPLETED"`, `Grade.status === "SUBMITTED"`, valid `Grade.gradeVersion >= 1`, matching parent defense `academicCycleId` and `groupId`, active `UserRole.STUDENT` profile/account, and all 4 valid finite components (`0..30`, `0..30`, `0..20`, `0..20`) with zero silent `0` substitution.
- **Idempotency & Non-Overwrite:** Existing `DRAFT`, `FINALIZED`, or `PUBLISHED` `FinalResult` records are never overwritten and their `version` is never altered by repeated ingestion. Concurrent `P2002` races on the same `gradeId` resolve safely to `ALREADY_EXISTS`.
- **Authorization (`UD-M10-16`):** Restricted to `EXAMINER_COMMITTEE` (`DefenseRecord.examinerId === req.user.id`, fail-closed without `Grade.examinerId` fallback). `DEPARTMENT_HEAD` remains read/validate-only in M10 pending departmental policy confirmation.

---

## 4. Upstream Contracts: M01, M02, M07

### 4.1 M01 — Identity & Access Management (Implemented)
- **Owner:** Leta Kasahun
- **Required Data:** `User` (`id`, `firstName`, `lastName`, `username`, `studentId`, `role`, `isActive`), `AuditLog`.
- **Integration:** Uses existing `authenticate`, `requireFirstLoginComplete`, and `authorize` middlewares (`apps/api/src/middlewares/`) and `UserRole` enum.

### 4.2 M02 — Academic Administration & Group Management (Implemented)
- **Owner:** Kalkidan Tamene
- **Required Data (verified from `apps/api/prisma/schema.prisma`):**
  - `AcademicCycle` (`id`, `name`, `startDate`, `endDate`, `createdAt`, `updatedAt`) — **note: no `isActive` boolean exists.** Cycles are listed ordered by `startDate desc`. Default/current cycle selection and overlapping cycle rules remain unresolved (`UD-M10-13`).
  - `Student` (`id` profile UUID, `userId` `User.id` UUID).
  - `ProjectGroup` (`id`, `name`, `academicCycleId`, `isActive` boolean).
  - `GroupMember` (`id`, `groupId`, `studentId` referencing `Student.id`, `academicCycleId`, `isLeader`, `leftAt`).
  - `AdvisorAssignment` (`groupId`, `advisorId`, `endedAt`).
- **Error Handling:** Missing group/student or unauthorized scope returns `403 Forbidden` or `404 Not Found`.

### 4.3 M07 — Advisor Supervision & Weekly Evaluation (Implemented)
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
  gradeId: string;
  defenseRecordId: string;
  studentProfileId: string;
  studentUserId: string;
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
- **Current Repository Status:** No Module 11 (`notifications` / `announcements`) implementation or shared service contract exists in `apps/api/src/modules/` as of Phase 4.5; publication transitions remain blocked on `UD-M10-07` and M11 integration stays pending.
- **Planned Contract:**

```typescript
export interface M10ResultPublishedEvent {
  eventType: "RESULT_PUBLISHED";
  resultId: string;
  studentUserId: string;
  studentProfileId: string;
  academicCycleId: string;
  publishedAt: string;
}
```
- **Error Handling:** Notification delivery failure must not roll back result publication (log error and retry/queue).

### 5.3 M12 — Reporting & Dashboard Management
- **Owner:** Mahlet Alemu
- **Purpose:** Provide read-only, role-authorized result summaries (e.g., pass/fail counts, average totals, cycle publication status) without exposing unpublished student marks to unauthorized roles.
