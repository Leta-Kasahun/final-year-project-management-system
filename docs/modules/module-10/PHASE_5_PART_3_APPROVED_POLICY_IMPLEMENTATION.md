# Module 10 — Phase 5.3: Approved Policy Implementation Record

**Document ID:** `M10-P5-003`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Branch:** `feature/grade-calculation-result-publication`  
**Status:** **IMPLEMENTED & VERIFIED** (Confirmed Policy Baseline Applied)

---

## 1. Confirmed Policy Baseline

The following Module 10 policies were confirmed and implemented in Phase 5.3:

- **`UD-M10-06` & `UD-M10-04` (Finalization & Individual Mark):**
  - Assigned `EXAMINER_COMMITTEE` edits `DRAFT` individual marks (`0..20`) and finalizes (`DRAFT -> FINALIZED`).
  - `DEPARTMENT_HEAD` monitors and validates; finalization permissions are not broadened.
- **`UD-M10-16` (Ingestion Authority):**
  - Both assigned `EXAMINER_COMMITTEE` (assigned defenses only) and `DEPARTMENT_HEAD` (department-wide) may trigger `POST /api/v1/results/ingest`.
- **`UD-M10-15` (Examiner Assignment):**
  - Strict fail-closed `DefenseRecord.examinerId === actor.userId` matching (no `Grade.examinerId` fallback).
- **`UD-M10-13` (Active Academic Cycle Resolution):**
  - `GET /api/v1/results/cycles` and `useActiveCycle` query support on `GET /api/v1/results`.
  - Inclusive `startDate <= now <= endDate`, ordered `startDate DESC` (tie-break `createdAt DESC`, `id ASC`), with explicit `academicCycleId` precedence.
- **Unchanged / Deferred:**
  - `ADVISOR` and `PROPOSAL_COMMITTEE` remain `403 FORBIDDEN`.
  - M11 notifications are deferred (post-commit hook comment only).

---

## 2. Verification Summary

- `academic-cycle-resolution.service.test.ts`: 4/4 passed.
- `result-ingestion.service.test.ts`: 7/7 passed.
- `apps/api` `lint`, `typecheck`, and `build`: passed (`exit 0`).
- `apps/web` `lint`, `tsc --noEmit`, and `next build`: passed (`exit 0`).
