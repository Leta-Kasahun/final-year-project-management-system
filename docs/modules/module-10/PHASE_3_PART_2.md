# Module 10 — Phase 3, Part 3.2: Result Finalization Business Logic

**Document ID:** `M10-P3-2`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Phase:** Phase 3, Part 3.2 — Result Finalization Business Logic  
**Status:** Complete

---

## 1. Service Responsibilities

- **`result-authorization.ts`:** Explicit `ResultActorContext` validation (`assertActorContext`, `assertCanViewResult`, `assertCanFinalizeOrEdit`). `SUPER_ADMIN` is explicitly denied academic finalization rights.
- **`result-query.service.ts`:** Scoped `listResults`, `getResultById`, and `getResultHistory`.
- **`result-validation.service.ts`:** `validateFinalizationReadiness` returning structured readiness (`isReady`, `missingComponents`, `invalidState`, `blockingReasons`, `calculatedTotal`).
- **`result-individual-mark.service.ts`:** Provisional `updateDraftIndividualMark` (0–20, accepts 0, `DRAFT`-only, optimistic `expectedVersion`).
- **`result-finalization.service.ts`:** `finalizeResult` verifying actor, `DRAFT` status, `defenseCompleted`, `sourceGradeVersion`, calling `calculateFinalGrade`, and atomically transitioning to `FINALIZED` with history via `IResultRepository.finalizeResultAtomically`.

---

## 2. Dependency Injection & Concurrency

All services accept `repo: IResultRepository` as a parameter, remaining decoupled from `MockResultRepository` and Prisma. Optimistic locking (`expectedVersion`) is enforced atomically inside `finalizeResultAtomically` and `updateDraftIndividualMark`.

---

## 3. Verification & Unresolved Policies

- All Phase 2, Part 3.1, and Part 3.2 tests executed via `tsx --test` and passed.
- Production finalization authority (`UD-M10-06`) and individual mark ownership (`UD-M10-04`) remain unresolved; provisional development rules are isolated in `result-authorization.ts`.
