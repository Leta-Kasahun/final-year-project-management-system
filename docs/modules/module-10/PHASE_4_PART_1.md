# Module 10 — Phase 4.1: Integration Contract Alignment

**Document ID:** `M10-P4-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 4.1 Complete (Contracts, Docs & Contract Tests Aligned; Prisma/DB Persistence Deferred to Phase 4.2)

---

## 1. Existing Contract Problems Identified

Audit of Module 10 against the implemented Module 2 (`apps/api/src/modules/academic-administration`) and Module 8 (`apps/api/src/modules/final-defense-grading`) in `apps/api/prisma/schema.prisma` confirmed six contract mismatches:

1. **1:1 vs. 1:N `DefenseRecord` → `Grade` Cardinality:** M10's `IResultRepository` (`findByDefenseRecordId`, `findUpstreamGradingRecord`) keyed upstream lookups by `defenseRecordId` alone, whereas M08 creates one `DefenseRecord` per `ProjectGroup` and multiple `Grade` rows (`@@unique([defenseRecordId, studentId])`), one per student.
2. **Ambiguous Student Identifiers:** M10 used `studentId` (university ID in mock fixtures) and `studentUserId`, whereas M01/M02/M08 separate three distinct student fields: `Student.id` (`studentProfileId`, stored in `Grade.studentId`), `User.id` (`studentUserId`, stored in `Student.userId`), and `User.studentId` (`universityStudentId`, nullable). Notably, M08's `toM08DefenseGradeInput` maps `studentId` to `User.id` and `studentProfileId` to `Student.id`.
3. **Incomplete M08 Handoff DTO:** `M08DefenseGradeInput` in M08 omitted `Grade.id`, `DefenseRecord.status`, `ProjectTitle.title`, `User.studentId`, and `studentName`, while naming the version field `gradeVersion` instead of `sourceGradeVersion`.
4. **Missing `sourceGradingStatus === "SUBMITTED"` Enforcement:** M10 validation and finalization checked `defenseCompleted` but did not verify that the individual upstream `Grade.status` is `"SUBMITTED"`.
5. **Non-existent `AcademicCycle.isActive` Assumption:** M10 documentation assumed `AcademicCycle.isActive`, which does not exist in M02's `AcademicCycle` Prisma model (`id`, `name`, `startDate`, `endDate`, `createdAt`, `updatedAt`).
6. **Mock Examiner Mapping:** `result.controller.ts` still maps dev usernames (`examiner1`, `examiner2`) to fictional `exm-001`/`exm-002` IDs and `MockResultRepository`.

---

## 2. Corrected Field Mapping

| M10 Contract Field | Type | Authoritative Source Model & Field | Notes |
| --- | --- | --- | --- |
| `gradeId` | `string` (UUID) | M08 `Grade.id` | Primary 1:1 upstream grade identity |
| `defenseRecordId` | `string` (UUID) | M08 `DefenseRecord.id` / `Grade.defenseRecordId` | Non-unique 1:N parent defense |
| `studentProfileId` | `string` (UUID) | M02 `Student.id` / M08 `Grade.studentId` | Academic student profile ID |
| `studentUserId` | `string` (UUID) | M01 `User.id` / M02 `Student.userId` | Authentication & student self-view ID |
| `universityStudentId` | `string \| null` | M01 `User.studentId` | Nullable university registration number |
| `academicCycleId` | `string` (UUID) | M02 `AcademicCycle.id` / M08 `Grade.academicCycleId` | Cycle scoping |
| `groupId` | `string` (UUID) | M02 `ProjectGroup.id` / M08 `Grade.groupId` | Group scoping |
| `approvedTitleId` | `string \| null` | M08 `DefenseRecord.approvedTitleId` | Nullable FK to M03 `ProjectTitle.id` |
| `projectTitle` | `string \| null` | M03 `ProjectTitle.title` | Joined via `DefenseRecord.approvedTitle` |
| `studentName` | `string` | M01 `User.firstName` + `User.lastName` | Joined via `Student.user` |
| `examinerId` | `string` (UUID) | M08 `Grade.examinerId` (and `DefenseRecord.examinerId`) | M01 `User.id` (`EXAMINER_COMMITTEE`) |
| `gradeVersion` | `number` | M08 `Grade.gradeVersion` | Copied into `FinalResultRecord.sourceGradeVersion` |
| `sourceGradingStatus` | `"DRAFT" \| "SUBMITTED"` | M08 `Grade.status` | Must be `"SUBMITTED"` to finalize |
| `defenseStatus` | `"SCHEDULED" \| "IN_PROGRESS" \| "COMPLETED" \| "CANCELLED"` | M08 `DefenseRecord.status` | Must be `"COMPLETED"` to finalize |

---

## 3. Entity Relationships

```text
M02 AcademicCycle (1) ──< (N) M02 ProjectGroup (1) ──< (N) M08 DefenseRecord
                                                               │
                                                               │ (1:N; @@unique([defenseRecordId, studentId]))
                                                               ▼
M02 Student (1) ────────< (N) M08 Grade (1) ────────── (0..1) M10 FinalResult (1) ──< (N) M10 ResultHistory
   │ (1:1 userId)                                              │ (uniqueness: gradeId @unique,
   ▼                                                           │  @@unique([defenseRecordId, studentProfileId]),
M01 User                                                       │  @@unique([studentProfileId, academicCycleId]))
```

- Repository lookups in `IResultRepository` now key individual records by `gradeId` (`findByGradeId`, `findUpstreamGradingRecordByGradeId`) and provide 1:N queries by `defenseRecordId` (`findAllByDefenseRecordId`, `findByDefenseAndStudentProfile`, `listUpstreamGradingRecordsByDefenseId`).

---

## 4. Finalization Readiness Requirements

Implemented in `validateFinalizationReadiness` and `finalizeResult`:

1. **Result State:** `FinalResultRecord.status === "DRAFT"`.
2. **Upstream Lookup & Identity Match:** Retrieve `UpstreamGradingRecord` via `findUpstreamGradingRecordByGradeId(result.gradeId)` and verify `upstream.gradeId === result.gradeId` and `upstream.defenseRecordId === result.defenseRecordId`.
3. **Completed Defense:** Require `upstream.defenseStatus === "COMPLETED"`.
4. **Submitted Student Grade:** Require `upstream.sourceGradingStatus === "SUBMITTED"`.
5. **Version Consistency:** Require `upstream.gradeVersion === result.sourceGradeVersion`.
6. **Component Completeness & Bounds:** Require all four components (`documentation` `0..30`, `implementation` `0..30`, `proposal` `0..20`, `individual` `0..20`) to be finite numbers, with total computed server-side (`0..100`).

No unapproved grading policy (passing threshold, letter grade, or advisor score weighting) was introduced.

---

## 5. Examiner Assignment Contract

Defined in `apps/api/src/modules/grade-calculation-result-publication/types/integration.types.ts`:

- `ExaminerAssignmentScope` (`examinerUserId`, `defenseRecordId`, `assignedViaDefense`, `assignedViaGrade`, `isAssigned`)
- `IExaminerAssignmentReader`:
  - `isExaminerAssignedToDefense(examinerUserId: string, defenseRecordId: string): Promise<boolean>`
  - `getExaminerAssignmentScope(examinerUserId: string, defenseRecordId: string): Promise<ExaminerAssignmentScope | null>`
  - `listAssignedDefenseIds(examinerUserId: string): Promise<string[]>`

**Exact M08 Source Needed in Phase 4.2:** Query `prisma.defenseRecord` and `prisma.grade` using the authenticated `req.user.id` against `DefenseRecord.examinerId` (nullable `User.id`) and `Grade.examinerId` (`User.id`).

---

## 6. Unresolved Decisions

Existing decisions `UD-M10-01`..`UD-M10-12` in `REQUIREMENTS.md` remain open where applicable, plus three integration-specific decisions surfaced during Phase 4.1:

| ID | Question | Impact | Owner |
| --- | --- | --- | --- |
| `UD-M10-13` | How should the default/current `AcademicCycle` be identified in UI/API filters when `AcademicCycle` only has `startDate` and `endDate` (and cycles may overlap or span timezones)? | Cycle filter defaults & cycle selector ordering | Dept Head / M02 & M10 Devs |
| `UD-M10-14` | Should M08's `M08DefenseGradeInput` / `toM08DefenseGradeInput` be extended to include `gradeId`, `defenseStatus`, `projectTitle`, `studentName`, and `universityStudentId`, or should M10's Phase 4.2 Prisma repository join `Grade` + `DefenseRecord` + `Student.user` + `ProjectTitle` directly? | Cross-module coupling vs. M08 contract completeness | M08 & M10 Devs |
| `UD-M10-15` | If `DefenseRecord.examinerId` is reassigned or differs from `Grade.examinerId` on an existing grade, should M10 authorization require `DefenseRecord.examinerId === userId` only, or `DefenseRecord.examinerId === userId \|\| Grade.examinerId === userId`? | Examiner authorization scope in `IExaminerAssignmentReader` | Dept Head / M08 & M10 Devs |

---

## 7. Recommendations for Phase 4.2

1. **Resolve `UD-M10-14` and `UD-M10-15`** before writing the Prisma repository and M08 adapter.
2. **Add `FinalResult` and `ResultHistory` Prisma models & migration** using `gradeId @unique`, `@@unique([defenseRecordId, studentProfileId])`, and `@@unique([studentProfileId, academicCycleId])` (without `defenseRecordId @unique`).
3. **Implement `PrismaResultRepository` & real `IExaminerAssignmentReader`** backed by PostgreSQL (`DefenseRecord`, `Grade`, `AcademicCycle`, `ProjectGroup`, `Student`, `User`, `AuditLog`), keeping `MockResultRepository` isolated to `NODE_ENV === "development" && MODULE10_MOCK_MODE`.
4. **Add an upstream sync/ingest path** (from M08 submitted grades in `COMPLETED` defenses) and `publishResult` / `GET /api/v1/results/me` endpoints once `UD-M10-06` and `UD-M10-07` are confirmed.
5. **Update Phase 4.3 frontend DTOs** (`apps/web/src/features/grade-calculation-result-publication/types/result.types.ts`, `ResultTable.tsx`, `ResultInformation.tsx`) to consume `universityStudentId`, `approvedTitleId`, `projectTitle`, `gradeId`, and real M02 cycle/group selectors.
