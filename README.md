# Final Year Project Management System (FYPMS)

A web-based Final Year Project Management System for managing student registration, group formation, title approvals, proposal and SRS reviews, weekly advisor supervision, final defense grading, and post-defense appeals.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`apps/web`)** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn / Base UI, TanStack Query, Zustand, Axios, Zod, Sonner |
| **Backend (`apps/api`)** | Node.js, Express 5, TypeScript, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL, Zod, HTTP-only JWT (`jsonwebtoken`), `bcryptjs`, `express-rate-limit`, `multer`, `xlsx` |
| **CI / Quality** | GitHub Actions, ESLint, TypeScript (`strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`) |

---

## Monorepo Architecture

```text
final-year-project-management-system/
├── .github/workflows/ci.yml        # CI pipeline (API & Web lint, typecheck, build)
├── AGENTS.md                       # Engineering, architecture, theme, and Git guidelines
├── package.json                    # Root npm workspaces configuration
├── apps/
│   ├── api/                        # Express 5 REST API (Port 5000)
│   │   ├── prisma/
│   │   │   ├── schema.prisma       # PostgreSQL Prisma schema
│   │   │   ├── migrations/         # Database migrations
│   │   │   └── seed.ts             # Idempotent core role seed script
│   │   └── src/
│   │       ├── config/             # Zod-validated env, CORS, HTTP-only JWT, appConfig
│   │       ├── lib/                # PrismaPg client singleton
│   │       ├── middlewares/        # authenticate, authorize, validate, rate-limit, upload, error
│   │       ├── shared/             # Cross-module enums, exceptions, types, utils
│   │       ├── modules/
│   │       │   ├── auth/           # Login, refresh rotation, logout, password change, first-login setup
│   │       │   ├── users/          # Super Admin user CRUD, role assignment, activation, password reset
│   │       │   └── provisioning/   # Department Head student registration & bulk Excel import/export
│   │       ├── app.ts              # Express app wiring
│   │       └── server.ts           # HTTP server & graceful shutdown
│   └── web/                        # Next.js 16 Frontend (Port 3000)
│       └── src/
│           ├── app/
│           │   ├── (auth)/         # /login, /first-login-setup, /change-password
│           │   └── (dashboard)/    # /dashboard/* role & module pages
│           ├── components/
│           │   ├── layout/         # DashboardShell, DashboardSidebar, DashboardHeader, UserMenu
│           │   └── ui/             # shadcn / Base UI primitives
│           ├── config/             # Zod-validated client env & appConfig
│           ├── constants/          # theme, routes, endpoints, roles, navigation
│           ├── features/           # Feature-scoped auth, users, provisioning modules
│           ├── hooks/              # Global hooks (useDebounce, useIsMobile)
│           ├── lib/                # Axios apiClient (withCredentials + refresh), queryClient
│           ├── providers/          # QueryProvider, AppProviders (Toaster)
│           ├── shared/             # Reusable TableToolbar, FilterMenu, FilterSelect, SearchHighlight, SortableTableHead, etc.
│           ├── stores/             # Zustand stores (useAuthStore, useUiStore)
│           └── proxy.ts            # Route protection & session redirect middleware
└── docs/                           # Project requirements & specification documents
```

---

## Getting Started

### 1. Prerequisites
- Node.js `>= 22`
- PostgreSQL `>= 15`

### 2. Install Dependencies
```powershell
npm install
```

### 3. Configure Environment Variables
Copy the example env files and update values as needed:
```powershell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
```

### 4. Database Setup & Seed
```powershell
npm exec --workspace=apps/api -- prisma migrate dev
npm run prisma:generate --workspace=apps/api
npm run db:seed --workspace=apps/api
```

### 5. Run Development Servers
```powershell
# Terminal 1 — API (http://localhost:5000)
npm run dev --workspace=apps/api

# Terminal 2 — Web (http://localhost:3000)
npm run dev --workspace=apps/web
```

---

## Seeded Core Accounts

| Role | Username | Password | Notes |
| --- | --- | --- | --- |
| `SUPER_ADMIN` | `superadmin` | `Admin@1234` | User & role management |
| `DEPARTMENT_HEAD` | `depthead` | `Dept@1234` | Student provisioning & bulk Excel import |
| `ADVISOR` | `advisor1` | `Advisor@1234` | Advisor dashboard |
| `EXAMINER_COMMITTEE` | `examiner1` | `Examiner@1234` | Examiner committee dashboard |
| `PROPOSAL_COMMITTEE` | `proposal1` | `Proposal@1234` | Proposal committee dashboard |
| `STUDENT` | `student1` | `Student@1234` | Completed first-login setup |
| `STUDENT` | `newstudent` | `newstudent#` | Pending `/first-login-setup` |

---

## Verification Commands

```powershell
# Backend
npm run lint --workspace=apps/api
npm run typecheck --workspace=apps/api
npm run build --workspace=apps/api

# Frontend
npm run lint --workspace=apps/web
npm run build --workspace=apps/web
```

## Reporting API

Reporting endpoints are available under `/api/v1/reporting` and require an
authenticated account that has completed first-login setup. Endpoints support
the `academicCycleId` filter. Dated submissions, reviews, weekly reports, and
grades also accept inclusive ISO date bounds (`from`, `to`); advisor workload
uses an academic cycle filter only. Paginated endpoints accept `page` and
`limit` (maximum 100).

| Endpoint | Access |
| --- | --- |
| `GET /academic-cycles` | All authenticated roles |
| `GET /department-overview` | Super Admin, Department Head |
| `GET /group-progress` | Super Admin, Department Head; Advisors see their own groups |
| `GET /student-performance` | Super Admin, Department Head, Advisors, Students; Students see only themselves |
| `GET /advisor-workload` | Super Admin, Department Head; Advisors see only their own workload |
| `GET /submissions-and-approvals` | Super Admin, Department Head, Examiner Committee, Proposal Committee |
| `GET /:report/export?format=csv\|xlsx` | Same access rules as the corresponding report |

Reporting pages are available in the dashboard at `/dashboard/reports`, with
dedicated pages for `/dashboard/reports/group-progress`,
`/dashboard/reports/student-performance`,
`/dashboard/reports/advisor-workload`, and
`/dashboard/reports/submissions`. Sidebar links are limited by role, and each
page also checks the signed-in user's role.

Each report page can export the currently filtered report as CSV or Excel
(`.xlsx`). Exports include all matching pages, up to 10,000 output rows; narrow
the filters if an export exceeds that limit.
