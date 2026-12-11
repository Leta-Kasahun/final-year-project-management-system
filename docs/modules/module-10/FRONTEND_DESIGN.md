# Module 10 — Grade Calculation & Result Publication: Frontend Design

**Document ID:** `M10-FE-001`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Status:** Phase 1 — Technical Design (Draft)

---

## 1. Visual & Architectural Standards

- **Theme (`apps/web/src/constants/theme.ts`):**
  - Primary: `#48B5E8` | Hover: `#279FD8` | Sidebar/Accent: `#3A5578`
  - Background: `#F2F2F2` | Border: `#E2E8F0` | Error: `#DC2626`
  - **Sharp-edge design (`0px` / `rounded-none`)** and **mobile-first** responsive grids (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`).
- **Mandatory Shared Component Reuse (`apps/web/src/shared/components/`):**
  - `TableToolbar`, `FilterMenu`, `FilterSelect`, `SearchHighlight`, `SortableTableHead`, `LoadingButton`, `FormField`, `ErrorAlert`, `PageSkeleton`, `Breadcrumbs`.

---

## 2. Feature Directory Structure

Consistent with `apps/web/src/features/identity-access-mngt/`:

```text
apps/web/src/features/grade-calculation-result-publication/
├── components/
│   ├── ResultManagementTable.tsx
│   ├── GradeBreakdownCard.tsx
│   ├── FinalizeResultDialog.tsx
│   ├── PublishResultDialog.tsx
│   ├── ResultStatusBadge.tsx
│   ├── ResultHistoryTimeline.tsx
│   └── StudentResultCard.tsx
├── hooks/
│   ├── useResults.ts
│   ├── useResultDetail.ts
│   ├── useStudentResult.ts
│   ├── useFinalizeResult.ts
│   └── usePublishResult.ts
├── schemas/
│   └── result.schema.ts
├── services/
│   └── result.service.ts
├── types/
│   └── result.types.ts
└── index.ts
```

---

## 3. Proposed Routes & Navigation

| Route | Roles | Purpose |
| --- | --- | --- |
| `/dashboard/results` | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE`, `ADVISOR` | Result management workspace (search, filter, finalize, publish) |
| `/dashboard/results/[id]` | `DEPARTMENT_HEAD`, `EXAMINER_COMMITTEE`, `ADVISOR` | Result details, grade breakdown, and audit history |
| `/dashboard/my-results` | `STUDENT` | Student's own published result dashboard |

---

## 4. User Flow Diagram

```mermaid
flowchart TD
    A["Examiner / Dept Head opens /dashboard/results"] --> B["Selects grading record"]
    B --> C["Views GradeBreakdownCard (Draft)"]
    C --> D["Clicks Finalize Result"]
    D --> E["FinalizeResultDialog confirmation"]
    E -->|POST /finalize| F["Status: FINALIZED"]
    F --> G["Dept Head clicks Publish Result"]
    G --> H["PublishResultDialog confirmation"]
    H -->|POST /publish| I["Status: PUBLISHED + M11 Notification"]
    I --> J["Student views /dashboard/my-results"]
```

---

## 5. Wireframes (Mobile-First, Sharp-Edge)

### 5.1 Result Management Workspace (`/dashboard/results`)
```text
+------------------------------------------------------------------+
| Breadcrumbs: Dashboard > Results                                 |
+------------------------------------------------------------------+
| [TableToolbar: Search student/group...] [Filter: Status v] [Cycle]|
+------------------------------------------------------------------+
| Student       | Group   | Total | Status     | Actions           |
|---------------+---------+-------+------------+-------------------|
| Abebe Kebede  | Group 4 | 88/100| FINALIZED  | [View] [Publish]  |
| Sara Tadesse  | Group 2 | 76/100| DRAFT      | [View] [Finalize] |
+------------------------------------------------------------------+
```

### 5.2 Student Result Dashboard (`/dashboard/my-results`)
```text
+------------------------------------------------------------------+
| My Final Project Result                       [Status: PUBLISHED]|
+------------------------------------------------------------------+
| Documentation:  26 / 30  | Implementation: 27 / 30               |
| Proposal:       18 / 20  | Individual:     17 / 20               |
+------------------------------------------------------------------+
| TOTAL MARK: 88 / 100     | Published: 2026-06-15 | Version: v1   |
+------------------------------------------------------------------+
```

---

## 6. TanStack Query & State Strategy

- **Query Keys:** `["results", filters]`, `["results", id]`, `["results", id, "history"]`, `["results", "me"]`.
- **Invalidation:** On `useFinalizeResult` or `usePublishResult` success, invalidate `["results"]`, `["results", id]`, and `["results", id, "history"]`.
- **UI States:** Every view handles Loading (`PageSkeleton`), Empty (informative card), Error (`ErrorAlert` with `getFriendlyErrorMessage`), and Permission-Denied (`403` fallback).
