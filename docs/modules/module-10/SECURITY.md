# Module 10 — Grade Calculation & Result Publication: Security & Authorization

**Document ID:** `M10-SEC-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 1 — Technical Design (Draft)

---

## 1. Role-Permission Matrix

> **Rules:**
> - `SUPER_ADMIN` must **not** receive academic grading, finalization, or publication permissions.
> - Unresolved permissions are explicitly marked `TO CONFIRM`.

| Action / Capability | `SUPER_ADMIN` | `DEPARTMENT_HEAD` | `EXAMINER_COMMITTEE` | `ADVISOR` | `PROPOSAL_COMMITTEE` | `STUDENT` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| View eligible grading records | No | Yes | Yes (Assigned) | No | No | No |
| Preview grade calculation | No | Yes | Yes (Assigned) | No | No | No |
| Finalize result (`DRAFT → FINALIZED`) | No | `TO CONFIRM` (`UD-M10-06`) | `TO CONFIRM` (`UD-M10-06`) | No | No | No |
| Publish result (`FINALIZED → PUBLISHED`) | No | `TO CONFIRM` (`UD-M10-07`) | `TO CONFIRM` (`UD-M10-07`) | No | No | No |
| View all department results | No | Yes | No | No | No | No |
| View assigned/advisee published results | No | Yes | Yes (Assigned) | `TO CONFIRM` (Advisees) | No | No |
| View own `PUBLISHED` result (`/me`) | No | No | No | No | No | Yes (Own only) |
| View `DRAFT` / `FINALIZED` results | No | Yes | Yes (Assigned) | No | No | **Never** |
| View grading & publication history | No | Yes | Yes (Assigned) | No | No | No |

---

## 2. Security Controls

1. **Authentication:** Every endpoint uses `authenticate` + `requireFirstLoginComplete` (`apps/api/src/middlewares/auth.middleware.ts`), verifying HTTP-only JWT cookies.
2. **IDOR Prevention:**
   - `GET /api/v1/results/me` derives `studentId` exclusively from `req.user.id`—never from URL or query parameters.
   - `EXAMINER_COMMITTEE` and `ADVISOR` queries filter by assignment scope in the repository layer.
3. **Unpublished Result Protection:** Student queries enforce `status: ResultStatus.PUBLISHED` in the database `WHERE` clause. `DRAFT` and `FINALIZED` records return `404 Not Found` to students.
4. **Server-Authoritative Calculation:** Any `totalMark` sent by the client is stripped by Zod and recalculated on the server (`BR-M10-05`).
5. **Concurrency & Transaction Safety:** Finalization and publication run inside `prisma.$transaction` with optimistic locking (`version` check) to prevent race conditions and duplicate publication.
6. **Immutability & Appeal Revisions:** Direct edits to `FINALIZED`/`PUBLISHED` marks are blocked (`409`). Only M09's authorized appeal revision workflow can create a new `resultVersion` while preserving the original snapshot.
7. **Audit Logging:** Every state transition records `actorId`, `action`, `previousStatus`, `newStatus`, and timestamp in `ResultHistory` and `AuditLog`.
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
