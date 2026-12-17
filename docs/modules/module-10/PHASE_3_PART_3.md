# Module 10 — Phase 3, Part 3.3: Backend REST API & Security

**Document ID:** `M10-P3-3`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Phase:** Phase 3, Part 3.3 — Backend REST API & Security  
**Status:** Complete

---

## A. Overview & Backend Architecture

Part 3.3 exposes the Phase 3 finalization workflow over Express 5 under `/api/v1/results` using `authenticate`, `requireFirstLoginComplete`, `authorize`, and `validate` middlewares, backed by `MockResultRepository` in development mock mode.

## B. Implemented Endpoints (`/api/v1/results`)

| Method | Endpoint | Purpose | Authorized Roles |
| --- | --- | --- | --- |
| `GET` | `/api/v1/results` | List/search/filter/paginate results | `EXAMINER_COMMITTEE` (assigned), `DEPARTMENT_HEAD` |
| `GET` | `/api/v1/results/:resultId` | Retrieve result details | `EXAMINER_COMMITTEE` (assigned), `DEPARTMENT_HEAD` |
| `POST` | `/api/v1/results/:resultId/validate` | Stateless finalization readiness check | `EXAMINER_COMMITTEE` (assigned), `DEPARTMENT_HEAD` |
| `PATCH` | `/api/v1/results/:resultId/individual-mark` | Provisional draft individual mark update | `EXAMINER_COMMITTEE` (assigned), `DEPARTMENT_HEAD` |
| `POST` | `/api/v1/results/:resultId/finalize` | Atomic `DRAFT → FINALIZED` transition | `EXAMINER_COMMITTEE` (assigned), `DEPARTMENT_HEAD` |
| `GET` | `/api/v1/results/:resultId/history` | Retrieve chronological audit history | `EXAMINER_COMMITTEE` (assigned), `DEPARTMENT_HEAD` |

## C. Mock-Mode Configuration

- `MODULE10_MOCK_MODE=false` (default) in `apps/api/src/config/env.ts` and `.env.example`.
- `/api/v1/results` is mounted in `apps/api/src/app.ts` **only** when `NODE_ENV === "development" && MODULE10_MOCK_MODE === true`.
- Mock responses include `X-Module10-Mode: mock` and `Cache-Control: no-store`.
- Seeded `examiner1` maps server-side to `exm-001` (`def-001`, `def-002`).

## D. Frontend Integration Contract (Part 3.4)

- **Base Path:** `/api/v1/results` (with `withCredentials: true` HTTP-only cookies).
- **Success Envelope:** `{ success: true, data: ..., message?: string }`.
- **Error Envelope:** `{ success: false, code: string, message: string, errors?: unknown[] }`.
- **Concurrency:** Send `expectedVersion` from the latest `FinalResultRecord` on `PATCH /individual-mark` and `POST /finalize`; handle `409 Conflict` by refreshing.
