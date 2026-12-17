# Module 10 — Grade Calculation & Result Publication: Security & Authorization

**Document ID:** `M10-SEC-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 5 — Aligned with Current Implementation (`UD-M10-06`, `UD-M10-07`, `UD-M10-15`, `UD-M10-16` & Advisor Policy Pending)

---

## 1. Role-Permission Matrix

> **Rules:**
> - `SUPER_ADMIN` must **not** receive academic grading, finalization, or publication permissions.
> - **Current Implemented Behavior vs. Pending Policy:** Unresolved permissions remain `TO CONFIRM` in policy and fail closed (`403 FORBIDDEN`) in runtime enforcement unless explicitly enabled. Currently, `ADVISOR` and `PROPOSAL_COMMITTEE` have **no** access to any `/api/v1/results/*` endpoint (`403 FORBIDDEN`).

| Action / Capability | `SUPER_ADMIN` | `DEPARTMENT_HEAD` | `EXAMINER_COMMITTEE` | `ADVISOR` | `PROPOSAL_COMMITTEE` | `STUDENT` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| View eligible grading records | No | Yes | Yes (Assigned) | No | No | No |
| Ingest submitted M08 grades (`POST /ingest`) | No | `TO CONFIRM` (`UD-M10-16`; currently `403`) | Yes (Assigned) | No | No | No |
| Preview / validate finalization readiness | No | Yes | Yes (Assigned) | No | No | No |
| Finalize result (`DRAFT → FINALIZED`) | No | `TO CONFIRM` (`UD-M10-06`; currently `403`) | Yes (Assigned; `UD-M10-06` provisional) | No | No | No |
| Publish result (`FINALIZED → PUBLISHED`) | No | `TO CONFIRM` (`UD-M10-07`; endpoint withheld `404`) | `TO CONFIRM` (`UD-M10-07`; endpoint withheld `404`) | No | No | No |
| View all department results | No | Yes | No | No | No | No |
| View assigned/advisee published results | No | Yes | Yes (Assigned) | **No currently (`403`)** *(Future advisee read policy `TO CONFIRM`)* | No | No |
| View own `PUBLISHED` result (`/me`) | No | No | No | No | No | Yes (Own only) |
| View `DRAFT` / `FINALIZED` results | No | Yes | Yes (Assigned) | No | No | **Never** |
| View grading & publication history | No | Yes | Yes (Assigned) | No | No | No |

---

## 2. Security Controls

1. **Authentication:** Every endpoint uses `authenticate` + `requireFirstLoginComplete` (`apps/api/src/middlewares/auth.middleware.ts`), verifying HTTP-only JWT cookies or Bearer tokens.
2. **IDOR & Scope Enforcement:**
   - `GET /api/v1/results/me` derives identity exclusively from `req.user.id` resolved through M02 `Student` (`where: { userId: req.user.id }`) and rejects unknown query parameters (`studentId`, `userId`, `status`) with `400 VALIDATION_ERROR`.
   - `EXAMINER_COMMITTEE` queries and actions filter strictly by assignment scope in the repository layer (`DefenseRecord.examinerId === req.user.id`, fail-closed pending `UD-M10-15`).
   - `ADVISOR` and `PROPOSAL_COMMITTEE` currently receive `403 FORBIDDEN` at both Express `authorize(...)` middleware (`result.routes.ts`) and service guards (`result-authorization.ts`); no advisor query or advisee-scoped endpoint is implemented, and any future advisor access to published advisee results requires formal departmental approval.
3. **Unpublished Result Protection:** Student queries enforce `status: ResultStatus.PUBLISHED` in the database `WHERE` clause and omit internal examiner/audit fields; `STUDENT` access to `GET /results`, `GET /results/:resultId`, and `GET /results/:resultId/history` is blocked with `403 FORBIDDEN`.
4. **Server-Authoritative Calculation:** Any `totalMark` sent by the client is stripped by Zod and recalculated on the server (`BR-M10-05`).
5. **Concurrency & Transaction Safety:** Draft updates and finalization run inside `prisma.$transaction` with `SELECT ... FOR UPDATE` row locks and optimistic locking (`version` check); publication remains withheld (`404`) pending `UD-M10-07`.
6. **Immutability & Appeal Revisions:** Direct edits to `FINALIZED`/`PUBLISHED` marks are blocked (`409`). Only M09's future authorized appeal revision workflow (`UD-M10-10`) can create a new `resultVersion` while preserving the original snapshot.
7. **Audit Logging:** Every implemented state transition records `actorId`, `action`, snapshot state, and timestamp in `ResultHistory` and `AuditLog`.
8. **Error Disclosure Prevention:** Production errors use `error.middleware.ts` without leaking stack traces or internal SQL details.
9. **Cookie & CSRF:** HTTP-only, `SameSite` cookies with CORS restricted via `appConfig.cors`.

---

## 3. Threat Model Summary

| Threat | Mitigation |
| --- | --- |
| Client-side total mark tampering | Server ignores client `totalMark` and recomputes from validated components. |
| Student viewing another student's result (IDOR) | `/me` uses `req.user.id` from verified JWT; no `:studentId` param exposed to students. |
| Student viewing unpublished (`DRAFT`/`FINALIZED`) marks | Repository enforces `status = PUBLISHED` for student queries. |
| Super Admin privilege abuse on academic grades | `SUPER_ADMIN` explicitly excluded from all Module 10 `authorize(...)` lists. |
| Concurrent double-publication | `prisma.$transaction` + `where: { id, version, status: FINALIZED }`. |
