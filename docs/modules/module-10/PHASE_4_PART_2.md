# Module 10 — Phase 4.2: PostgreSQL & Prisma Integration

**Document ID:** `M10-P4-002`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 4.2 Complete (PostgreSQL Schema, Migration, `PrismaResultRepository`, and Live DB Integration Tests Verified)

---

## 1. Schema Changes & Migration

- **Schema File:** `apps/api/prisma/schema.prisma`
- **Migration Name:** `20261216170232_add_module10_grade_calculation_results`
- **Enums Added:**
  - `ResultStatus`: `DRAFT`, `FINALIZED`, `PUBLISHED`
  - `ResultHistoryAction`: `CREATED`, `DRAFT_UPDATED`, `FINALIZED`, `PUBLISHED`, `APPEAL_REVISED`
- **Models Added:**
  - `FinalResult`:
    - `gradeId` (`@unique @db.Uuid` → M08 `Grade.id`, `onDelete: Restrict`)
    - `defenseRecordId` (`@db.Uuid` → M08 `DefenseRecord.id`, `onDelete: Restrict`, non-unique `@@index([defenseRecordId])`)
    - `academicCycleId` (`@db.Uuid` → M02 `AcademicCycle.id`, `onDelete: Restrict`)
    - `groupId` (`@db.Uuid` → M02 `ProjectGroup.id`, `onDelete: Restrict`)
    - `studentProfileId` (`@db.Uuid` → M02 `Student.id`, `onDelete: Restrict`)
    - `studentUserId` (`@db.Uuid` → M01 `User.id`, `onDelete: Restrict`)
    - `sourceGradeVersion` (`Int`), `documentationMark`, `implementationMark`, `proposalMark`, `individualMark`, `totalMark` (`Decimal(5, 2)?`)
    - `status` (`ResultStatus`), `version` (`Int`), `resultVersion` (`Int`), `finalizedById`, `finalizedAt`, `publishedById`, `publishedAt`
    - Uniqueness constraints: `gradeId @unique`, `@@unique([defenseRecordId, studentProfileId])`, `@@unique([studentProfileId, academicCycleId])`.
    - Display/title fields (`User.studentId`, `User.firstName`/`lastName`, `DefenseRecord.approvedTitleId`, `ProjectTitle.title`) are joined from M01/M03 relations rather than duplicated on `FinalResult`.
  - `ResultHistory`: immutable audit snapshots (`resultId`, `resultVersion`, `action`, `previousState` JSON, `newState` JSON, `version`, `actorId` → `User.id`, `reason`, `createdAt`).
- **Audit Enum Extensions:** `apps/api/src/shared/enums/audit.enum.ts` adds `RESULT_DRAFT_CREATED`, `RESULT_INDIVIDUAL_MARK_UPDATED`, `RESULT_FINALIZED`, and `AuditEntityType.FINAL_RESULT`.

---

## 2. Repository Implementation & Explicit Selection

- **`PrismaResultRepository`** (`apps/api/src/modules/grade-calculation-result-publication/repository/prisma-result.repository.ts`) + mapper (`prisma-result.mapper.ts`):
  - Implements `IResultRepository` and `IExaminerAssignmentReader` against live PostgreSQL via `prisma`.
  - Queries M02/M08 models (`Grade`, `GradeComponent`, `DefenseRecord`, `ProjectTitle`, `Student`, `User`) without altering M02 or M08 code.
  - Validates UUID inputs safely (`isUuid`) before querying `@db.Uuid` columns and maps Prisma `P2002` unique violations to `ConflictError` (`409`).
- **Repository Factory** (`result-repository.factory.ts` & `apps/api/src/app.ts`):
  - `createModule10Repository` throws if `NODE_ENV === "production" && MODULE10_MOCK_MODE === true`.
  - Selects `MockResultRepository` **only** when `NODE_ENV === "development" && MODULE10_MOCK_MODE === true`.
  - Selects `PrismaResultRepository` in all other cases (`development` with mock disabled, `test`, and `production`), with zero silent fallback to mock data.
- **Controller Identity Handling** (`controllers/result.controller.ts`):
  - `DEV_EXAMINER_MAPPINGS` is strictly gated on `isMockMode === true`; database-backed mode always passes the authenticated `req.user.id` directly.

---

## 3. Atomic Transactions & Concurrency Guarantees

1. **Draft Creation (`createDraftResult`):** Runs in `prisma.$transaction`, verifies the upstream `Grade` row and its `defenseRecordId`/`academicCycleId`/`groupId`/`studentProfileId`/`studentUserId` match, inserts `FinalResult`, `ResultHistory` (`CREATED`), and `AuditLog` (`RESULT_DRAFT_CREATED`).
2. **Individual Mark Update (`updateDraftIndividualMark`):** Locks the `FinalResult` row (`SELECT ... FOR UPDATE`), validates `DRAFT` status and `expectedVersion`, executes conditional `updateMany` (`where: { id, version, status: DRAFT }`), and writes `ResultHistory` (`DRAFT_UPDATED`) + `AuditLog` (`RESULT_INDIVIDUAL_MARK_UPDATED`) atomically.
3. **Result Finalization (`finalizeResultAtomically`):** Locks the `FinalResult` row (`FOR UPDATE`), re-reads `FinalResult` alongside `Grade` and `DefenseRecord` inside the same transaction, enforces `DRAFT` status, `expectedVersion`, `gradeId`/`defenseRecordId` match, `DefenseRecord.status === COMPLETED`, `Grade.status === SUBMITTED`, and `Grade.gradeVersion === sourceGradeVersion`, recalculates `totalMark` server-side via `calculateFinalGrade`, conditionally updates `FinalResult` (`FINALIZED`, `version + 1`), and writes `ResultHistory` (`FINALIZED`) + `AuditLog` (`RESULT_FINALIZED`). Any failure rolls back the entire transaction.

---

## 4. Test Results

- **Real PostgreSQL Integration Tests (`vitest`, live `fypms_db`):**
  - `src/modules/grade-calculation-result-publication/tests/prisma-result.integration.test.ts`: **5 passed, 0 failed** (covers repository factory, multi-student defense result creation, student ID mapping + nullable `universityStudentId`, duplicate prevention, fail-closed `DefenseRecord.examinerId === null` scope, incomplete defense / `DRAFT` grade / `gradeVersion` mismatch, concurrent individual-mark updates, concurrent finalization, history persistence, transaction rollback, and real HTTP `/api/v1/results` JWT requests).
- **Existing Module 10 Regression Suites (`tsx --test`, mock-backed):**
  - Backend (5 suites): **56 passed, 0 failed**.
  - Frontend (2 files): **6 passed, 0 failed**.

---

## 5. Unresolved Decisions & Remaining Gaps

- **`UD-M10-13` (Academic Cycle Selection):** `AcademicCycle` has `startDate`/`endDate` and no `isActive`; default/overlapping cycle policy remains open.
- **`UD-M10-14` (M08 Contract Extension):** `PrismaResultRepository` reads M08/M02/M01 Prisma relations directly; M08's `M08DefenseGradeInput` remains untouched.
- **`UD-M10-15` (Examiner Authority Ambiguity — Fail-Closed):** `PrismaResultRepository.isExaminerAssigned` requires `DefenseRecord.examinerId === req.user.id` (strict non-null match) and denies access when `DefenseRecord.examinerId` is `null` or reassigned, even if `Grade.examinerId` matches.
- **Deferred Scope (Future Phases):**
  - Automated ingestion/creation endpoint or hook from M08 completed defenses into `FinalResult`.
  - Result publication (`FINALIZED → PUBLISHED`), student result endpoints/pages (`UD-M10-07`), and Phase 4.3 frontend DTO/filter alignment.
