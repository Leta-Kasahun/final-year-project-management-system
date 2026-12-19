# Module 8 — Final Defense & Examiner Grading Workflow

## Owned Models
- `DefenseRecord`
- `Grade`
- `GradeComponent` (`DOCUMENTATION` max 30, `IMPLEMENTATION` max 30, `PROPOSAL` max 20 — examiner total **80**; `INDIVIDUAL` max 20 is retained in the enum solely for historical records and comes exclusively from the approved Advisor Evaluation CP1–CP6 in Module 10)
- `DefenseHistory`

## API Endpoints (`/api/v1/defenses`)
- `GET /api/v1/defenses/eligible-groups` — List active project groups with an approved title (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`)
- `GET /api/v1/defenses/examiners` — List active Examiner Committee users (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`)
- `GET /api/v1/defenses` — List defense records with pagination, status/cycle filters, and search (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`)
- `POST /api/v1/defenses` — Create a defense record and initialize draft grade sheets (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`)
- `GET /api/v1/defenses/:defenseId` — Get full defense detail, project materials (approved title, proposal, SRS, GitHub URL), member grades, and history (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`)
- `PATCH /api/v1/defenses/:defenseId` — Update defense date, venue, assigned examiner, notes, or status (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`)
- `PUT /api/v1/defenses/:defenseId/grades` — Save draft component scores (`EXAMINER_COMMITTEE`)
- `POST /api/v1/defenses/:defenseId/grades/submit` — Validate and lock final examiner scores (`EXAMINER_COMMITTEE`)
- `GET /api/v1/defenses/:defenseId/history` — View defense & grading audit history (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`)
- `GET /api/v1/defenses/:defenseId/grading-contract` — Export `M08DefenseGradeInput[]` for Module 10 (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`)
- `GET /api/v1/defenses/contract/submitted` — Export all submitted `M08DefenseGradeInput[]` records for Module 10 (`EXAMINER_COMMITTEE`, `DEPARTMENT_HEAD`)

## Module 10 Integration Contract
Import `defenseContractService` and `M08DefenseGradeInput` from `apps/api/src/modules/final-defense-grading/index.js`:
- `defenseContractService.getGradingInputsByDefenseId(defenseId)`
- `defenseContractService.listSubmittedGradingInputs(academicCycleId?)`
