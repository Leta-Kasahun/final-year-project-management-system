# Backend Module: `project-title-managment-examination`

> **Mount Path:** `/api/v1/titles` (configured in `apps/api/src/app.ts`)  
> **Location:** `apps/api/src/modules/project-title-managment-examination/`

---

## 1. Architecture & Layer Responsibilities

This module follows strict layered separation and SOLID boundaries:

```text
routes/        ──► Auth, RBAC, Zod request validation, Multer PDF upload
controllers/   ──► Extracts TitleRequestContext, calls service, formats JSON / streams PDF
services/      ──► Enforces domain rules, leader checks, magic-byte PDF checks, audit logging
repository/    ──► Prisma queries & atomic transactions with row-level FOR UPDATE locks
schemas/       ──► Zod schemas & title text normalization
types/         ──► Request context & DTO interfaces (never leaks server filePath)
test/          ──► Vitest unit, security E2E, and workflow E2E test suites
```

### File Inventory
- `types/title.types.ts` — DTOs (`TitleRoundDto`, `ProjectTitleDto`, `TitleDecisionDto`, `MyGroupTitlesDto`, `GroupTitleMonitoringDto`, `AuthorizedFileResult`).
- `schemas/title.schema.ts` — Zod validation (`saveTitleDraftBodySchema`, `submitDecisionBodySchema`, `listTitleRoundsQuerySchema`, `monitoringQuerySchema`, `slotUploadParamsSchema`, `normalizeTitleText`).
- `repository/title.selects.ts` — Reusable Prisma `select` / `include` definitions.
- `repository/title-query.repository.ts` — Read queries for student group context, examiner queue, monitoring, approved lookup, and file authorization context.
- `repository/title-mutation.repository.ts` — Atomic transactions for draft upsert, slot PDF attachment, round submission, review start, decision recording, and `AuditLog` writes.
- `services/title.mapper.ts` — Maps Prisma payloads to safe DTOs (exposes `hasFile` boolean instead of raw server disk paths).
- `services/title-student.service.ts` — Group leader draft/upload/submission rules and replaced-PDF cleanup.
- `services/title-review.service.ts` — Examiner queue/decision workflow, Department Head monitoring, downstream approved-title lookup, and `BR-18` file streaming authorization.
- `controllers/title.controller.ts` & `routes/title.routes.ts` — Express 5 router and async handlers.

---

## 2. Database Models & Enums (`apps/api/prisma/schema.prisma`)

- **Enums:**
  - `TitleRoundStatus`: `DRAFT` | `SUBMITTED` | `UNDER_REVIEW` | `APPROVED_TITLE_SELECTED` | `ALL_REJECTED`
  - `TitleDecisionType`: `APPROVED` | `REJECTED_ALL`
  - `ProjectTitleStatus`: `PENDING` | `APPROVED` | `REJECTED`
- **Models:**
  - `TitleSubmissionRound`: Linked to `ProjectGroup` (`groupId`), unique `[groupId, roundNumber]`, tracks `status`, `createdById`, `submittedById`, `submittedAt`.
  - `ProjectTitle`: Linked to `TitleSubmissionRound` (`roundId`), unique `[roundId, slotIndex]` (`1..3`) and `[roundId, normalizedTitle]`, stores `title`, `description`, `status`, `reviewComment`, and PDF metadata (`fileName`, `filePath`, `mimeType`, `fileSizeBytes`, `uploadedById`).
  - `TitleDecision`: `1:1` with `TitleSubmissionRound` (`roundId @unique`), optional `selectedTitleId @unique`, stores `decisionType`, `feedback`, `decidedById`, `decidedAt`.

---

## 3. Key Technical Mechanisms & Security Controls

### Concurrency & Data Integrity
- **Row-Level Locking (`FOR UPDATE`):** `saveDraftRound` and `submitDraftRound` lock the `ProjectGroup` row inside `prisma.$transaction`, preventing concurrent requests from creating two open rounds. `startRoundReview` and `recordRoundDecision` lock the `TitleSubmissionRound` row so decisions are strictly single-execution and immutable.
- **Title Swap Disambiguation:** When updating existing draft slots in `saveDraftRound`, existing `normalizedTitle` values are temporarily disambiguated before writing new values so swapping titles between Slots 1–3 never triggers `P2002` unique constraint failures.
- **BR-05 & BR-06 Enforcement:** Submission checks all 3 slots (`1`, `2`, `3`) exist with distinct normalized titles, non-empty descriptions, and attached PDFs. Approval checks `selectedTitleId` belongs to that exact `roundId`, marking the selected title `APPROVED` and the other two `REJECTED`.

### Secure PDF Upload & Download Pipeline
- **Upload Middleware (`middlewares/upload.middleware.ts`):** `titlePdfUpload` stores files using UUID filenames (`<uuid>.pdf`) under `apps/api/uploads/titles/` (gitignored), enforcing `.pdf` extension, PDF mimetype, and **10 MB max**.
- **Middleware Order Security:** Auth, RBAC, and route param validation run **before** `titlePdfUpload.single("file")`, rejecting unauthorized or malformed requests before disk I/O occurs.
- **Magic-Byte Verification (`shared/utils/file.util.ts`):** `hasPdfSignature` verifies the `%PDF-` header (`0x25 0x50 0x44 0x46 0x2D`) on disk. Invalid files are immediately deleted and return `400 Bad Request`.
- **Orphan File Cleanup:** Replacing a draft slot PDF deletes the previous file after commit; removing a draft slot deletes its stored file; `errorHandler` and `try/catch` clean up newly uploaded files on any validation/DB failure; `MulterError` (`LIMIT_FILE_SIZE`) maps cleanly to `400 FILE_TOO_LARGE`.
- **Authorized File Serving (`BR-18`):** `resolveSafeUploadPath` prevents `..` path traversal, responses set `X-Content-Type-Options: nosniff`, and access is scoped by role:
  - `STUDENT`: active `GroupMember` (`leftAt: null`) of the owning group (including `DRAFT`).
  - `ADVISOR`: active `AdvisorAssignment` (`endedAt: null`) on non-`DRAFT` rounds.
  - `EXAMINER_COMMITTEE` & `DEPARTMENT_HEAD`: any non-`DRAFT` round.
  - `PROPOSAL_COMMITTEE`: **only** `ProjectTitle` records with `status === APPROVED`.

---

## 4. API Endpoints (`/api/v1/titles`)

All endpoints require `authenticate` and `requireFirstLoginComplete`.

| Method | Path | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/my-group` | `STUDENT` | Active group info, `isLeader`/`canManageDraft` flags, approved title, and rounds |
| `POST` | `/rounds/draft` | `STUDENT` (Leader) | Create or update the group's single `DRAFT` round (1–3 slots) |
| `PUT` | `/rounds/:roundId/slots/:slotIndex/file` | `STUDENT` (Leader) | Upload or replace `.pdf` (≤ 10 MB) for slot `1\|2\|3` in `DRAFT` |
| `POST` | `/rounds/:roundId/submit` | `STUDENT` (Leader) | Validate 3 distinct titles + descriptions + PDFs and submit (`DRAFT -> SUBMITTED`) |
| `GET` | `/rounds` | `EXAMINER_COMMITTEE` | Paginated, searchable, filterable queue (excludes `DRAFT`) |
| `GET` | `/rounds/:roundId` | `EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`, own `STUDENT`, assigned `ADVISOR` | Round detail + prior submitted round history |
| `PATCH` | `/rounds/:roundId/start-review` | `EXAMINER_COMMITTEE` | Transition `SUBMITTED -> UNDER_REVIEW` |
| `POST` | `/rounds/:roundId/decision` | `EXAMINER_COMMITTEE` | Record `APPROVED` (1 title) or `REJECTED_ALL` (mandatory feedback) + optional per-title comments |
| `GET` | `/monitoring` | `DEPARTMENT_HEAD` | Group-level title status overview across cycles |
| `GET` | `/groups/:groupId/approved` | `STUDENT` (own), `ADVISOR` (assigned), `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE`, `PROPOSAL_COMMITTEE` | Approved title lookup for downstream Proposal gating |
| `GET` | `/files/:titleId` | Authorized per `BR-18` | Stream (`inline`) or download (`?download=true`) PDF attachment |

---

## 5. Running Backend Tests

```powershell
# Unit tests (schemas & file security) + E2E Security & Workflow suites (Vitest)
npm test --workspace=apps/api

# Typecheck & build
npm run typecheck --workspace=apps/api
npm run build --workspace=apps/api
```
