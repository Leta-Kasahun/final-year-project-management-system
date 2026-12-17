# Module 10 — Grade Calculation & Result Publication: Database Design

**Document ID:** `M10-DB-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 4.2 — PostgreSQL & Prisma Integration Implemented (`20261216170232_add_module10_grade_calculation_results`)

> **Implemented Baseline:** `FinalResult`, `ResultHistory`, `ResultStatus`, and `ResultHistoryAction` are implemented in `apps/api/prisma/schema.prisma` and applied via migration `20261216170232_add_module10_grade_calculation_results`. Redundant display columns (`universityStudentId`, `studentName`, `approvedTitleId`, `projectTitle`) are intentionally not duplicated on `FinalResult` and are joined via `studentUser` (`User`) and `defenseRecord.approvedTitle` (`DefenseRecord` / `ProjectTitle`).

---

## 1. Existing Database Baseline

From `apps/api/prisma/schema.prisma`, Modules 1–8 and Module 10 (`FinalResult`, `ResultHistory`) are implemented:
- **M01:** `User` (`id` UUID, `firstName`, `lastName`, `username`, `email`, `studentId` university string ID, `role` `UserRole`, `isActive`), `AuditLog`.
- **M02:**
  - `Student` (`id` profile UUID, `userId` `@unique` referencing `User.id`)
  - `AcademicCycle` (`id`, `name`, `startDate`, `endDate`, `createdAt`, `updatedAt` — **no `isActive` boolean**)
  - `ProjectGroup` (`id`, `name`, `academicCycleId`, `isActive`, `@@unique([id, academicCycleId])`)
  - `GroupMember` (`id`, `groupId`, `studentId` referencing `Student.id`, `academicCycleId`, `isLeader`, `leftAt`)
- **M03:** `ProjectTitle` (`id`, `title`, ...)
- **M08:**
  - `DefenseRecord` (`id`, `groupId`, `academicCycleId`, `approvedTitleId`, `examinerId` referencing `User.id`, `status` `DefenseStatus`, `completedAt`)
  - `Grade` (`id`, `defenseRecordId`, `academicCycleId`, `groupId`, `studentId` referencing `Student.id`, `examinerId` referencing `User.id`, `status` `GradeStatus`, `gradeVersion`, `@@unique([defenseRecordId, studentId])`)
  - `GradeComponent` (`gradeId`, `component` `GradeComponentType`, `maxScore`, `score`, `@@unique([gradeId, component])`)

---

## 2. Architectural Decision: Separate Result Model vs. Extending M08

| Approach | Advantages | Disadvantages |
| --- | --- | --- |
| **Option A: Separate `FinalResult` + `ResultHistory` models in M10** (Adopted) | Clear ownership boundary; M08 owns raw defense evaluation, M10 owns calculated/finalized/published result & versioning; avoids bloating M08 tables. | Requires foreign key reference to M08's `Grade.id` (`gradeId`) and `DefenseRecord.id` (`defenseRecordId`). |
| **Option B: Extend M08 grading model** | Fewer joins for single-record reads. | Mixes M08 defense workflow with M10 publication/appeal-revision lifecycle; high merge-conflict risk between M08 and M10 developers. |

**Decision:** Adopted **Option A** (`FinalResult` + `ResultHistory`), referencing M08's `Grade.id` (`gradeId @unique`) as the 1:1 upstream grade identity and `DefenseRecord.id` (`defenseRecordId` non-unique, 1:N) without duplicating M08's defense scheduling or examiner assignment tables.

---

## 3. Entity-Relationship Diagram

```mermaid
erDiagram
    AcademicCycle ||--o{ ProjectGroup : "contains"
    ProjectGroup ||--o{ DefenseRecord : "scheduled for"
    DefenseRecord ||--o{ Grade : "1:N student grades"
    Student ||--o{ Grade : "evaluated in"
    Grade ||--o| FinalResult : "1:1 upstream grade"
    DefenseRecord ||--o{ FinalResult : "1:N group defense"
    Student ||--o{ FinalResult : "studentProfileId"
    User ||--o{ FinalResult : "studentUserId / finalizedById / publishedById"
    FinalResult ||--o{ ResultHistory : "has audit snapshots"
    User ||--o{ ResultHistory : "actorId"

    FinalResult {
        uuid id PK
        uuid gradeId UK
        uuid defenseRecordId FK
        uuid academicCycleId FK
        uuid groupId FK
        uuid studentProfileId FK
        uuid studentUserId FK
        int sourceGradeVersion
        decimal documentationMark
        decimal implementationMark
        decimal proposalMark
        decimal individualMark
        decimal totalMark
        enum status
        int version
        int resultVersion
        uuid finalizedById FK
        datetime finalizedAt
        uuid publishedById FK
        datetime publishedAt
        datetime createdAt
        datetime updatedAt
    }

    ResultHistory {
        uuid id PK
        uuid resultId FK
        int resultVersion
        enum action
        json previousState
        json newState
        int version
        uuid actorId FK
        string reason
        datetime createdAt
    }
```

---

## 4. Implemented Prisma Schema (`apps/api/prisma/schema.prisma`)

```prisma
enum ResultStatus {
  DRAFT
  FINALIZED
  PUBLISHED
}

enum ResultHistoryAction {
  CREATED
  DRAFT_UPDATED
  FINALIZED
  PUBLISHED
  APPEAL_REVISED
}

model FinalResult {
  id                 String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  gradeId            String       @unique @db.Uuid
  defenseRecordId    String       @db.Uuid
  academicCycleId    String       @db.Uuid
  groupId            String       @db.Uuid
  studentProfileId   String       @db.Uuid
  studentUserId      String       @db.Uuid
  sourceGradeVersion Int

  documentationMark  Decimal?     @db.Decimal(5, 2)
  implementationMark Decimal?     @db.Decimal(5, 2)
  proposalMark       Decimal?     @db.Decimal(5, 2)
  individualMark     Decimal?     @db.Decimal(5, 2)
  totalMark          Decimal?     @db.Decimal(5, 2)

  status             ResultStatus @default(DRAFT)
  version            Int          @default(1)
  resultVersion      Int          @default(1)

  finalizedById      String?      @db.Uuid
  finalizedAt        DateTime?
  publishedById      String?      @db.Uuid
  publishedAt        DateTime?

  createdAt          DateTime     @default(now())
  updatedAt          DateTime     @updatedAt

  grade         Grade           @relation(fields: [gradeId], references: [id], onDelete: Restrict)
  defenseRecord DefenseRecord   @relation(fields: [defenseRecordId], references: [id], onDelete: Restrict)
  academicCycle AcademicCycle   @relation(fields: [academicCycleId], references: [id], onDelete: Restrict)
  group         ProjectGroup    @relation(fields: [groupId], references: [id], onDelete: Restrict)
  student       Student         @relation(fields: [studentProfileId], references: [id], onDelete: Restrict)
  studentUser   User            @relation("FinalResultStudentUser", fields: [studentUserId], references: [id], onDelete: Restrict)
  finalizedBy   User?           @relation("FinalResultFinalizer", fields: [finalizedById], references: [id], onDelete: SetNull)
  publishedBy   User?           @relation("FinalResultPublisher", fields: [publishedById], references: [id], onDelete: SetNull)
  history       ResultHistory[]

  @@unique([defenseRecordId, studentProfileId])
  @@unique([studentProfileId, academicCycleId])
  @@index([defenseRecordId])
  @@index([academicCycleId, status])
  @@index([groupId])
  @@index([studentUserId, status])
}

model ResultHistory {
  id            String              @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  resultId      String              @db.Uuid
  resultVersion Int                 @default(1)
  action        ResultHistoryAction
  previousState Json?
  newState      Json
  version       Int
  actorId       String              @db.Uuid
  reason        String?
  createdAt     DateTime            @default(now())

  result FinalResult @relation(fields: [resultId], references: [id], onDelete: Cascade)
  actor  User        @relation("ResultHistoryActor", fields: [actorId], references: [id], onDelete: Restrict)

  @@index([resultId, createdAt])
  @@index([actorId])
}
```

---

## 5. Transaction Boundaries, Concurrency & Integrity

1. **Atomic Transactions with Row Locking:** `createDraftResult`, `updateDraftIndividualMark`, and `finalizeResultAtomically` in `PrismaResultRepository` execute inside `prisma.$transaction`, locking the target `FinalResult` row via `SELECT "id" FROM "FinalResult" WHERE "id" = ...::uuid FOR UPDATE` before validating and mutating.
2. **Optimistic Concurrency Control:** Updates use `where: { id, version: expectedVersion, status: DRAFT }` and increment `version: { increment: 1 }`. `finalizeResultAtomically` re-verifies `grade.id`, `grade.defenseRecordId`, `grade.defenseRecord.status === COMPLETED`, `grade.status === SUBMITTED`, `grade.gradeVersion === sourceGradeVersion`, and recalculates `totalMark` via `calculateFinalGrade` inside the same transaction before writing `ResultHistory` and `AuditLog`.
3. **1:N Defense Integrity & Duplicate Prevention:** `defenseRecordId` is **not** unique on `FinalResult` (one defense serves 3–5 group members). Uniqueness is enforced per student grade via `gradeId @unique`, `@@unique([defenseRecordId, studentProfileId])`, and `@@unique([studentProfileId, academicCycleId])`.
4. **Numeric Precision:** `Decimal(5, 2)` aligns with M08's `GradeComponent.score Decimal(5, 2)` and supports both integer and decimal marks (`UD-M10-05`) without IEEE-754 floating-point drift.
