# Module 10 — Phase 4.3: Frontend and API Contract Alignment

**Document ID:** `M10-P4-003`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 4.3 Complete (Frontend DTO, Components, Navigation, and Tests Aligned with Real PostgreSQL API)

---

## 1. Files Changed

- **Modified:**
  - `apps/web/src/constants/navigation.ts` — exposed `Result Management` (`EXAMINER_COMMITTEE`) and `Result Monitoring` (`DEPARTMENT_HEAD`) without requiring `isModule10MockEnabled`.
  - `apps/web/src/features/grade-calculation-result-publication/types/result.types.ts` — aligned `ResultRecord` and `ResultHistoryEntry` (`ResultHistoryAction`) with the Phase 4.2 backend DTO.
  - `apps/web/src/features/grade-calculation-result-publication/utils/result-display.ts` — added `RESULT_HISTORY_ACTION_LABELS`, `formatUniversityStudentId`, and `formatProjectTitle`.
  - `apps/web/src/features/grade-calculation-result-publication/utils/result-errors.ts` — generalized `WORKSPACE_UNAVAILABLE` wording.
  - `apps/web/src/features/grade-calculation-result-publication/components/ResultWorkspaceAccess.tsx` — removed the `!isModule10MockEnabled` gate blocking real PostgreSQL workspaces.
  - `apps/web/src/features/grade-calculation-result-publication/components/ResultManagementWorkspace.tsx` — restricted the `"Development mode"` banner strictly to `isModule10MockEnabled`.
  - `apps/web/src/features/grade-calculation-result-publication/components/ResultTable.tsx` — replaced legacy `studentId`/`projectId` with `universityStudentId` (fallback `"No university ID"`), `projectTitle`, and `Grade`/`Defense` identifiers per student row.
  - `apps/web/src/features/grade-calculation-result-publication/components/ResultInformation.tsx` — displays `University student ID`, `Student profile ID`, `Student user ID`, `Project title`, `Approved title ID`, `Grade ID`, `Defense record ID`, `Group ID`, `Academic cycle ID`, `Result version`, and `Source grade version`.
  - `apps/web/src/features/grade-calculation-result-publication/components/IndividualMarkDialog.tsx` — displays `universityStudentId` and `gradeId`.
  - `apps/web/src/features/grade-calculation-result-publication/components/FinalizeResultDialog.tsx` — displays `universityStudentId`, `projectTitle`, and shows the dev-reset notice only when `isModule10MockEnabled` is true.
  - `apps/web/src/features/grade-calculation-result-publication/components/ResultHistory.tsx` — uses `RESULT_HISTORY_ACTION_LABELS` covering all backend `ResultHistoryAction` values.
  - `apps/web/src/features/grade-calculation-result-publication/services/result.service.test.ts` — expanded DTO mapping, multi-student defense, nullable `universityStudentId`, and `409` conflict tests.
  - `apps/web/src/features/grade-calculation-result-publication/utils/result-behavior.test.ts` — added `formatUniversityStudentId`, `formatProjectTitle`, and `RESULT_HISTORY_ACTION_LABELS` assertions.
- **Created:**
  - `apps/web/src/features/grade-calculation-result-publication/components/result-ui.test.ts` — SSR rendering tests for `ResultTable`, `ResultInformation`, `IndividualMarkDialog`, `FinalizeResultDialog`, `ResultHistory`, and `ResultPagination`.

---

## 2. Legacy Fields Removed or Replaced

| Legacy Field | Replaced With | Purpose |
| --- | --- | --- |
| `studentId` | `studentProfileId`, `studentUserId`, `universityStudentId` | Separates M02 `Student.id`, M01 `User.id`, and nullable `User.studentId` |
| `projectId` | `approvedTitleId`, `projectTitle` | Aligns with M08 `DefenseRecord.approvedTitleId` and M03 `ProjectTitle.title` |
| *(missing)* | `gradeId` | Associates each `ResultRecord` 1:1 with M08 `Grade.id` under a shared `defenseRecordId` |

---

## 3. Final Frontend / API DTO Contract

```typescript
export interface ResultRecord extends ResultSnapshot {
  id: string;
  gradeId: string;
  defenseRecordId: string;
  academicCycleId: string;
  groupId: string;
  approvedTitleId: string | null;
  projectTitle: string | null;
  studentProfileId: string;
  studentUserId: string;
  universityStudentId: string | null;
  studentName: string;
  sourceGradeVersion: number;
  finalizedById: string | null;
  finalizedAt: string | null;
  publishedById: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
```

Endpoints verified against `apps/web/src/constants/endpoints.ts` and `apps/api/src/modules/grade-calculation-result-publication/routes/result.routes.ts`:
- `GET /api/v1/results`
- `GET /api/v1/results/:resultId`
- `POST /api/v1/results/:resultId/validate`
- `PATCH /api/v1/results/:resultId/individual-mark`
- `POST /api/v1/results/:resultId/finalize`
- `GET /api/v1/results/:resultId/history`

---

## 4. Updated Screens & Components

- **Examiner Results Workspace** (`/dashboard/examiner/results`): Lists per-student results (separate rows per `gradeId` even when sharing `defenseRecordId`), supports search/filter/pagination, validates readiness via backend, edits draft individual marks with `expectedVersion`, and finalizes eligible results.
- **Department Head Monitoring Workspace** (`/dashboard/department-head/results`): Displays the same aligned student, project title, `Grade`/`Defense` metadata, readiness validation, and persisted history while remaining strictly read-only (`canEditDraft` returns `false` for `DEPARTMENT_HEAD`).

---

## 5. Tests Added & Results

- **Module 10 Frontend Tests (`tsx --test`, 3 files):** **10 passed, 0 failed**
  - `result.service.test.ts`: DTO mapping, multi-student defense, nullable `universityStudentId`, query/payload verification, `409` conflict surfacing without silent retries.
  - `result-behavior.test.ts`: mark validation, zero vs. missing marks, `formatUniversityStudentId`, `formatProjectTitle`, `RESULT_HISTORY_ACTION_LABELS`, role restrictions (`EXAMINER_COMMITTEE` draft-only vs. `DEPARTMENT_HEAD` read-only), cache key isolation, and `409` review triggers.
  - `result-ui.test.ts`: `renderToStaticMarkup` verification of `ResultTable`, `ResultInformation`, `IndividualMarkDialog`, `FinalizeResultDialog`, `ResultHistory`, and `ResultPagination`.
- **Module 10 Backend Regression Tests (`tsx --test`, 5 suites):** **56 passed, 0 failed**
- **Module 10 PostgreSQL Integration Tests (`vitest`, live `fypms_db`):** **5 passed, 0 failed**

---

## 6. Lint, Typecheck & Build Results

- `npm run lint --workspace=apps/web`: **Passed**
- `npm exec --workspace=apps/web -- tsc --noEmit`: **Passed**
- `npm run build --workspace=apps/web`: **Passed** (`35/35` static pages, including `/dashboard/examiner/results` and `/dashboard/department-head/results`)
- `npm run lint --workspace=apps/api`: **Passed**
- `npm run typecheck --workspace=apps/api`: **Passed**
- `npm run build --workspace=apps/api`: **Passed**

---

## 7. Remaining Integration Gaps & Unresolved Issues

- **M08 → M10 Draft Ingestion:** Creating initial `FinalResult` rows from completed M08 defenses still requires an ingestion endpoint/trigger in a subsequent phase.
- **Publication & Student Result Pages:** `FINALIZED → PUBLISHED` transitions and student result viewing remain deferred (`UD-M10-07`).
- **Cycle / Group Filter Selectors:** `ResultTableToolbar` currently uses text inputs for `academicCycleId` and `groupId` pending resolution of `UD-M10-13` (cycle ordering/selection without `isActive`).
- **Examiner Assignment Ambiguity (`UD-M10-15`):** Backend remains fail-closed on `DefenseRecord.examinerId === req.user.id`.
- **Mixed Test Runners (`vitest` vs. `node:test`):** `npm test --workspace=apps/web` (`vitest run`) matches `src/**/*.test.ts` and fails on M02/M10 `node:test` files; Module 10 frontend tests run via `tsx --test`.
