# Final Year Project Management System (FYPMS)

A full-stack, role-based web application for managing university Final Year Projects—from user provisioning, academic cycle setup, and 3–5 member group formation through project title examination, proposal review, SRS & GitHub workspace management, weekly task planning, advisor supervision, final defense 30/30/20/20 grading, result publication, post-defense appeals, notifications, and department reporting.

> **Looking for the click-by-click user walkthrough?** See [**End-to-End System Walkthrough**](./docs/END_TO_END_WORKFLOW_WALKTHROUGH.md) for the exact step-by-step flow across all 6 roles, accounts to create, buttons to click, and expected transitions.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`apps/web`)** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn / Base UI, TanStack Query, Zustand, Axios, Zod, Sonner |
| **Backend (`apps/api`)** | Node.js `>= 22`, Express 5, TypeScript, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL `>= 15`, Zod, HTTP-only JWT (`jsonwebtoken`), `bcryptjs`, `express-rate-limit`, `helmet`, `multer`, `xlsx` |
| **CI / Quality** | GitHub Actions, Vitest, ESLint, TypeScript (`strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`) |

---

## Monorepo Architecture

```text
final-year-project-management-system/
├── .github/workflows/ci.yml              # CI pipeline (Prisma generate, API & Web lint, typecheck, build)
├── AGENTS.md                             # Engineering, architecture, theme, and Git guidelines
├── package.json                          # Root npm workspaces & concurrent dev runner
├── docs/                                 # Requirements PDF, E2E walkthrough & module specifications
│   ├── END_TO_END_WORKFLOW_WALKTHROUGH.md
│   ├── Final_Year_Project_Management_System_Requirements.pdf
│   ├── MODULE_2_ACADEMIC_ADMINISTRATION.md
│   ├── MODULE_3PROJECT_TITLE_MANAGEMENT_GUIDE.md
│   └── modules/module-10/
├── apps/
│   ├── api/                              # Express 5 REST API (Port 5000)
│   │   ├── prisma/
│   │   │   ├── schema.prisma             # PostgreSQL Prisma schema (all modules)
│   │   │   ├── migrations/               # 14 versioned SQL migrations
│   │   │   ├── seed.ts                   # Idempotent seed orchestrator
│   │   │   ├── seed-demo-titles.ts       # Demo groups, title rounds, decisions & PDFs
│   │   │   ├── seed-demo-tasks.ts        # Demo tasks, progress & advisor feedback
│   │   │   └── seed-demo-all.ts          # Demo proposals, SRS, supervision, defenses, results, appeals, notifications
│   │   └── src/
│   │       ├── config/                   # Zod-validated env, CORS, HTTP-only JWT, appConfig
│   │       ├── lib/                      # PrismaPg client singleton
│   │       ├── middlewares/              # authenticate, authorize, requireFirstLoginComplete, validate, rate-limit, upload, error
│   │       ├── shared/                   # Cross-module enums, exceptions, types, utils
│   │       ├── modules/
│   │       │   ├── identity-access-mngt/ # auth, users, provisioning
│   │       │   ├── academic-administration/
│   │       │   ├── project-title-managment-examination/
│   │       │   ├── proposal-management/
│   │       │   ├── project-workspace/
│   │       │   ├── task-planning-progress/
│   │       │   ├── advisor-supervision/
│   │       │   ├── final-defense-grading/
│   │       │   ├── grade-calculation-result-publication/
│   │       │   ├── appeal-management/
│   │       │   ├── reporting/
│   │       │   └── notification-management/
│   │       ├── app.ts                    # Express router wiring
│   │       └── server.ts                 # HTTP server & graceful shutdown
│   └── web/                              # Next.js 16 Frontend (Port 3000)
│       └── src/
│           ├── app/
│           │   ├── (auth)/               # /login, /first-login-setup, /change-password
│           │   └── (dashboard)/          # /dashboard/* role & module pages
│           ├── components/
│           │   ├── layout/               # DashboardShell, DashboardSidebar, DashboardHeader, UserMenu
│           │   └── ui/                   # shadcn / Base UI primitives
│           ├── config/                   # Zod-validated client env & appConfig
│           ├── constants/                # theme, routes, endpoints, roles, navigation
│           ├── features/                 # 10 feature modules matching backend domains
│           ├── hooks/                    # useDebounce, useIsMobile
│           ├── lib/                      # Axios apiClient (withCredentials + refresh), queryClient
│           ├── providers/                # QueryProvider, AppProviders
│           ├── shared/                   # TableToolbar, FilterMenu, FilterSelect, SearchHighlight, SortableTableHead, etc.
│           ├── stores/                   # Zustand stores (useAuthStore, useUiStore)
│           └── proxy.ts                  # Route protection & session redirect middleware
```

---
>Archtectural overview
[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/leta-kasahun/final-year-project-management-system?utm_source=readme&utm_medium=badge)
## Getting Started

### 1. Prerequisites
- Node.js `>= 22`
- PostgreSQL `>= 15`

### 2. Install Dependencies
```powershell
npm install
```

### 3. Configure Environment Variables
Copy the example env file and update `DATABASE_URL` / JWT secrets as needed:
```powershell
Copy-Item apps/api/.env.example apps/api/.env
```
Ensure `apps/web/.env` points `NEXT_PUBLIC_API_URL` to `http://localhost:5000/api/v1`.

### 4. Database Setup & Seed
```powershell
npm exec --workspace=apps/api -- prisma migrate dev
npm run prisma:generate --workspace=apps/api
npm run db:seed --workspace=apps/api
```

### 5. Run Development Servers
```powershell
# Run API (http://localhost:5000) and Web (http://localhost:3000) concurrently
npm run dev
```
Or run separately:
```powershell
npm run dev --workspace=apps/api
npm run dev --workspace=apps/web
```

---

## Seeded Accounts Summary

Running `npm run db:seed --workspace=apps/api` seeds core accounts, 3 demo project groups (`Alpha`, `Beta`, `Gamma`), and sample records across every module:

| Role | Username | Password | Notes |
| --- | --- | --- | --- |
| `SUPER_ADMIN` | `superadmin` | `Admin@1234` | User & role management |
| `DEPARTMENT_HEAD` | `depthead` | `Dept@1234` | Student provisioning, cycles, groups, monitoring, result publish |
| `ADVISOR` | `advisor1`, `advisor2` | `Advisor@1234` | Assigned advisor (`advisor1`) + secondary advisor (`advisor2`) |
| `EXAMINER_COMMITTEE` | `examiner1`, `examiner2` | `Examiner@1234` | Title examination, defense grading, result finalization, appeals |
| `PROPOSAL_COMMITTEE` | `proposal1`, `proposal2` | `Proposal@1234` | Proposal review & revision requests |
| `STUDENT` | `student1`–`student9` | `Student@1234` | Demo members across Groups Alpha (`student1` leader), Beta (`student4` leader), Gamma (`student7` leader) |
| `STUDENT` | `newstudent` | `newstudent#` | Pending `/first-login-setup` |

---

## API Mounts (`/api/v1`)

| Prefix | Module |
| --- | --- |
| `/api/v1/auth` | Authentication, token refresh, password change, first-login setup |
| `/api/v1/users` | Super Admin user & role management |
| `/api/v1/provisioning` | Single & bulk Excel student provisioning |
| `/api/v1/academic` | Academic cycles, registrations, groups, leaders, advisors |
| `/api/v1/titles` | Three-title drafts, PDF concept papers, Examiner examination, monitoring |
| `/api/v1/proposals` | Proposal submission, versions & Proposal Committee review |
| `/api/v1/workspace` | SRS document versions & GitHub repository URL |
| `/api/v1/tasks` | Weekly task planning, progress updates & advisor feedback |
| `/api/v1/supervision` | Advisor weekly reports & per-student weekly evaluations |
| `/api/v1/defenses` | Defense scheduling & 30/30/20/20 grading |
| `/api/v1/results` | Result ingestion, validation, finalization, publication & student results |
| `/api/v1/appeals` | Post-defense appeals, supporting PDFs, decisions & result revisions |
| `/api/v1/reporting` | Department, group, student, advisor & submission reports + CSV/XLSX export |
| `/api/v1/notifications` | Notifications & Department Head announcements |

### Reporting API
Reporting endpoints under `/api/v1/reporting` require an authenticated account with completed first-login setup, support `academicCycleId`, inclusive ISO date bounds (`from`, `to`) on dated reports, and `page`/`limit` (maximum `100`):

| Endpoint | Access |
| --- | --- |
| `GET /academic-cycles` | All authenticated roles |
| `GET /department-overview` | Super Admin, Department Head |
| `GET /group-progress` | Super Admin, Department Head; Advisors see their own groups |
| `GET /student-performance` | Super Admin, Department Head, Advisors, Students (students see only themselves) |
| `GET /advisor-workload` | Super Admin, Department Head; Advisors see only their own workload |
| `GET /submissions-and-approvals` | Super Admin, Department Head, Examiner Committee, Proposal Committee |
| `GET /:report/export?format=csv\|xlsx` | Same access rules as the corresponding report (up to 10,000 rows) |

---

## Verification Commands

```powershell
# Backend
npm run lint --workspace=apps/api
npm run typecheck --workspace=apps/api
npm run build --workspace=apps/api
npm test --workspace=apps/api

# Frontend
npm run lint --workspace=apps/web
npm exec --workspace=apps/web -- tsc --noEmit
npm run build --workspace=apps/web
npm test --workspace=apps/web
```
