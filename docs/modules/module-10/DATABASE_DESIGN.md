# Module 10 — Grade Calculation & Result Publication: Database Design

**Document ID:** `M10-DB-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 1 — Technical Design (Draft Proposal)

> **Important:** No Prisma models or migrations are created in Phase 1. Any Prisma schema below is a **draft proposal** requiring alignment with M08 and M02 before Phase 2/3 implementation.

---

## 1. Existing Database Baseline

From `apps/api/prisma/schema.prisma`, only **Module 1 (Identity & Access Management)** models currently exist:
- `User` (`id` UUID, `firstName`, `lastName`, `username`, `email`, `studentId`, `passwordHash`, `role` `UserRole`, `isActive`)
- `FirstLoginSetup`
- `RefreshToken`
- `AuditLog` (`id`, `actorId`, `action`, `entityType`, `entityId`, `metadata` Json, `ipAddress`, `userAgent`, `createdAt`)

---

## 2. Architectural Decision: Separate Result Model vs. Extending M08

| Approach | Advantages | Disadvantages |
| --- | --- | --- |
| **Option A: Separate `FinalResult` + `ResultHistory` models in M10** (Recommended) | Clear ownership boundary; M08 owns raw defense evaluation, M10 owns calculated/finalized/published result & versioning; avoids bloating M08 tables. | Requires foreign key reference to M08's `defenseRecordId`. |
| **Option B: Extend M08 grading model** | Fewer joins for single-record reads. | Mixes M08 defense workflow with M10 publication/appeal-revision lifecycle; high merge-conflict risk between M08 and M10 developers. |

**Recommendation:** Adopt **Option A** (`FinalResult` + `ResultHistory`), referencing M08's `defenseRecordId` without duplicating M08's defense scheduling or examiner assignment data.

---

## 3. Proposed Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ FinalResult : "student / finalizer / publisher"
    FinalResult ||--o{ ResultHistory : "has audit snapshots"
    User ||--o{ ResultHistory : "actor"

    FinalResult {
        uuid id PK
        uuid defenseRecordId UK
        uuid academicCycleId
        uuid projectId
        uuid groupId
        uuid studentId FK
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
        decimal documentationMark
        decimal implementationMark
        decimal proposalMark
        decimal individualMark
        decimal totalMark
        enum previousStatus
        enum newStatus
        uuid actorId FK
        string reason
        uuid appealId
        datetime createdAt
    }
```

---

## 4. Draft Prisma Schema Proposal

```prisma
// DRAFT PROPOSAL — Requires agreement with M02 & M08 before migration

enum ResultStatus {
  DRAFT
  FINALIZED
  PUBLISHED
}

enum ResultHistoryAction {
  CALCULATED
  FINALIZED
  PUBLISHED
  APPEAL_REVISED
}

model FinalResult {
  id                 String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  defenseRecordId    String       @unique @db.Uuid
  academicCycleId    String       @db.Uuid
  projectId          String       @db.Uuid
  groupId            String       @db.Uuid
  studentId          String       @db.Uuid

  // Precision: Decimal(5, 2) supports 0.00 to 100.00 if decimals are allowed (UD-M10-05)
  documentationMark  Decimal      @db.Decimal(5, 2)
  implementationMark Decimal      @db.Decimal(5, 2)
  proposalMark       Decimal      @db.Decimal(5, 2)
  individualMark     Decimal      @db.Decimal(5, 2)
  totalMark          Decimal      @db.Decimal(5, 2)

  status             ResultStatus @default(DRAFT)
  version            Int          @default(1) // Optimistic concurrency lock
  resultVersion      Int          @default(1) // Incremented on appeal revision

  finalizedById      String?      @db.Uuid
  finalizedAt        DateTime?
  publishedById      String?      @db.Uuid
  publishedAt        DateTime?

  createdAt          DateTime     @default(now())
  updatedAt          DateTime     @updatedAt

  student     User            @relation("StudentResults", fields: [studentId], references: [id])
  finalizedBy User?           @relation("FinalizedResults", fields: [finalizedById], references: [id])
  publishedBy User?           @relation("PublishedResults", fields: [publishedById], references: [id])
  history     ResultHistory[]

  @@unique([studentId, academicCycleId])
  @@index([academicCycleId, status])
  @@index([groupId])
  @@index([studentId, status])
}

model ResultHistory {
  id                 String              @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  resultId           String              @db.Uuid
  resultVersion      Int
  action             ResultHistoryAction
  documentationMark  Decimal             @db.Decimal(5, 2)
  implementationMark Decimal             @db.Decimal(5, 2)
  proposalMark       Decimal             @db.Decimal(5, 2)
  individualMark     Decimal             @db.Decimal(5, 2)
  totalMark          Decimal             @db.Decimal(5, 2)
  previousStatus     ResultStatus?
  newStatus          ResultStatus
  actorId            String              @db.Uuid
  reason             String?
  appealId           String?             @db.Uuid
  createdAt          DateTime            @default(now())

  result FinalResult @relation(fields: [resultId], references: [id], onDelete: Cascade)
  actor  User        @relation("ResultHistoryActor", fields: [actorId], references: [id])

  @@index([resultId, createdAt])
  @@index([actorId])
}
```

---

## 5. Transaction Boundaries, Concurrency & Integrity

1. **Atomic Transactions:** Finalization (`DRAFT → FINALIZED`), Publication (`FINALIZED → PUBLISHED`), and Appeal Revision (`APPEAL_REVISED`) must each execute inside `prisma.$transaction(async (tx) => { ... })`.
2. **Optimistic Concurrency Control:** Updates use `where: { id, version: expectedVersion, status: expectedStatus }` and increment `version: { increment: 1 }`. If `count === 0`, throw `ConflictError` (`409`).
3. **Duplicate Publication Prevention:** Enforced by `status: FINALIZED` in the `where` clause + `@unique([studentId, academicCycleId])` + `defenseRecordId @unique`.
4. **Numeric Precision:** `Decimal(5, 2)` is proposed to support both integer and decimal marks (`UD-M10-05`) without IEEE-754 floating-point drift.
