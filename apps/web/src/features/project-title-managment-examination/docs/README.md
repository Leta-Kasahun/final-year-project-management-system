# Frontend Feature: `project-title-managment-examination`

> **Location:** `apps/web/src/features/project-title-managment-examination/`  
> **Routes:** `/dashboard/student/titles`, `/dashboard/examiner/titles`, `/dashboard/academic/titles` (linked from role hubs `/dashboard/student`, `/dashboard/examiner`, `/dashboard/department-head`, and `/dashboard/advisor`)

---

## 1. Architecture & Separation of Concerns

All business rules, form state, validation, API requests, and PDF binary fetching live **outside** React UI components:

```text
types/       ──► TypeScript interfaces matching API DTOs & query parameters
schemas/     ──► Client Zod schemas (distinct 3 titles, PDF ≤ 10 MB, decision checks)
services/    ──► Axios calls via apiClient (JSON, multipart/form-data, blob PDFs)
utils/       ──► Pure status badge maps (globals.css tokens), slot builders, PDF blob opener
hooks/       ──► TanStack Query hooks + UI controller hooks (state & mutation orchestration)
components/  ──► Pure presentational components (zero business logic, DRY, rounded-none)
test/        ──► Vitest suite validating schemas & UI helper logic
```

### Controller Hooks vs. Presentational Components
- **Controller Hooks (`hooks/`):**
  - `use-titles.ts`: Query keys (`TITLE_QUERY_KEYS`) and TanStack Query hooks (`useMyGroupTitles`, `useTitleRounds`, `useTitleRoundDetail`, `useTitleMonitoring`, `useApprovedGroupTitle`) + mutations with automatic cache invalidation and `notify` toast feedback.
  - `use-title-draft-controller.ts`: Derives `slots` from server `draftRound` + local text overrides (no cascading `useEffect` `setState`), validates partial drafts vs. full 3-title submissions, persists drafts automatically before slot PDF upload, and maps Zod errors per slot.
  - `use-examiner-review-controller.ts`: Manages queue search debounce, status filter, sorting, pagination, `startReview` trigger, per-title `titleComments`, and `APPROVED` / `REJECTED_ALL` decision validation.
  - `use-title-monitoring-controller.ts`: Manages Department Head monitoring search, status filters, and pagination.
- **UI-Only Components (`components/`):**
  - Reusable shared blocks: `TitleStatusBadge`, `TitlePdfActions`, `TablePagination`, `ApprovedTitleBanner`, `TitleHistoryList`, `TitleSlotCard`.
  - Role Workspaces: `StudentTitlesWorkspace`, `ExaminerRoundsTable`, `ExaminerRoundReviewDialog`, `ExaminerTitlesWorkspace`, `TitleMonitoringWorkspace`, and `AdvisorApprovedTitleBlock` (embedded in `MyGroupsWorkspace`).
  - Reuses `@/shared/components` (`TableToolbar`, `FilterMenu`, `SearchHighlight`, `SortableTableHead`, `LoadingButton`, `FormField`, `ErrorAlert`, `DashboardSkeleton`, `TableSkeleton`, `ComingSoonCard`).

---

## 2. Theme & Layout Compliance

- **Shared `globals.css` Tokens:** Components consume semantic CSS-variable utility classes (`bg-bg-surface`, `bg-bg-main`, `bg-bg-hover`, `bg-bg-active`, `border-border-default`, `text-text-primary`, `text-text-body`, `text-text-secondary`, `text-text-error`, `text-text-success`, `bg-brand-primary`, `hover:bg-brand-hover`, `bg-secondary`, `bg-accent`, `bg-destructive`, `bg-success`) rather than hardcoding hex colors.
- **Sharp Edges:** All cards, tables, dialogs, inputs, badges, and buttons use `rounded-none` (`0px` radius).
- **Fixed Desktop Sidebar:** `DashboardSidebar` uses `lg:sticky lg:top-0 lg:h-screen` with scrollable `<nav>` so navigation remains fixed while workspace tables scroll.

---

## 3. Client Validation & Authenticated PDF Handling

1. **Client Validation (`schemas/title.schema.ts`):**
   - `validateTitlePdfFile`: Validates `.pdf` extension, PDF MIME type, non-empty size, and `MAX_TITLE_PDF_SIZE_BYTES` (`10 MB`) before sending network requests.
   - `saveDraftSchema` & `fullRoundSubmissionSchema`: Enforce distinct normalized titles (trimmed, collapsed whitespace, case-insensitive) and require all 3 titles, descriptions, and PDFs prior to submission.
   - `examinerDecisionSchema`: Requires `selectedTitleId` for `APPROVED` and minimum 3-character `feedback` for `REJECTED_ALL`.
2. **Authenticated PDF View & Download (`utils/title-ui.util.ts`):**
   - `openOrDownloadTitlePdf` fetches PDFs via `apiClient` (`responseType: "blob"`), which automatically attaches the Bearer token, `withCredentials` cookies, and single-flight JWT refresh—keeping files protected behind backend `BR-18` authorization.

---

## 4. App Router Mapping

| Route | Role(s) | Page Purpose |
| :--- | :--- | :--- |
| `/dashboard/student` | `STUDENT` | Student overview hub linking to `My Groups` and `Project Titles` |
| `/dashboard/student/titles` | `STUDENT` | `StudentTitlesWorkspace` — draft builder, PDF uploads, history |
| `/dashboard/examiner` | `EXAMINER_COMMITTEE` | Examiner overview hub linking to `Title Examination` |
| `/dashboard/examiner/titles` | `EXAMINER_COMMITTEE` | `ExaminerTitlesWorkspace` — queue table & review dialog |
| `/dashboard/academic/titles` | `DEPARTMENT_HEAD` | `TitleMonitoringWorkspace` — department-wide title status table |
| `/dashboard/advisor` & `/dashboard/my-groups` | `ADVISOR`, `STUDENT` | Advisor hub & `MyGroupsWorkspace` with `AdvisorApprovedTitleBlock` |

---

## 5. Running Frontend Checks & Tests

```powershell
# Frontend unit tests (Vitest)
npm test --workspace=apps/web

# Lint, TypeScript & production build
npm run lint --workspace=apps/web
npm exec --workspace=apps/web -- tsc --noEmit
npm run build --workspace=apps/web
```
