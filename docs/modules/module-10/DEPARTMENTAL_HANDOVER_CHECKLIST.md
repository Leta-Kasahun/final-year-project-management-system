# Module 10 — Departmental Handover Checklist

**Module:** Module 10 — Grade Calculation & Result Publication  
**Branch:** `feature/grade-calculation-result-publication`

## Pre-UAT Environment Checklist
- [ ] Confirm `NEXT_PUBLIC_ENABLE_MODULE10_MOCK=false` in target environment.
- [ ] Confirm PostgreSQL migrations (`20261216170232_add_module10_grade_calculation_results`) are applied.
- [ ] Confirm test/UAT accounts exist for `EXAMINER_COMMITTEE` (assigned & unassigned), `DEPARTMENT_HEAD`, `STUDENT`, and `ADVISOR`.
- [ ] Confirm `API` (`/api/v1/results/*`) and `Web` (`/dashboard/examiner/results`, `/dashboard/department-head/results`, `/dashboard/student/results`) are reachable.

## Departmental UAT Execution Checklist
- [ ] Execute `DAT-M10-01` through `DAT-M10-15` using [`DEPARTMENTAL_SIGN_OFF_TEMPLATE.md`](DEPARTMENTAL_SIGN_OFF_TEMPLATE.md).
- [ ] Record actual results, evidence, tester names, and execution dates.
- [ ] Verify `AuditLog` and `ResultHistory` entries for `CREATED`, `DRAFT_UPDATED`, `FINALIZED`, and `PUBLISHED`.

## Post-UAT Release Gate
- [ ] All `DAT-M10-01..15` scenarios marked `PASS` by authorized stakeholders.
- [ ] Formal signatures collected in [`DEPARTMENTAL_SIGN_OFF_TEMPLATE.md`](DEPARTMENTAL_SIGN_OFF_TEMPLATE.md).
