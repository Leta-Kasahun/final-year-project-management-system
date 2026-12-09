# AGENTS.md — Engineering Guidelines

## 1. Core Engineering Principles
- **SOLID & Single Responsibility**: Every file, module, service, and component must have one clear responsibility. Split domain-specific logic into focused files instead of creating monoliths.
- **YAGNI & KISS**: Build only what is required by the current task. Avoid speculative abstractions, unused tables, or over-engineered boilerplate.
- **DRY (No Duplication)**: Reuse existing shared helpers, exceptions, types, hooks, and UI components. Never duplicate utilities or types across `shared/` and feature modules.
- **Concise Files**: Keep source files focused and under ~150 lines where practical.
- **Strict Type Safety**: Never use `any`. Respect `strict`, `exactOptionalPropertyTypes`, and `noUncheckedIndexedAccess`.
- **Clean Code**: Remove dead code and inline comments that merely restate the code. Never leave `console.log` statements in committed application code.

---

## 2. Backend Architecture (`apps/api`)
Follow strict layered separation inside `apps/api/src/`:

- `config/` — Zod-validated environment (`env.ts`), CORS, HTTP-only JWT (`access` + `refresh`), and `appConfig`.
- `lib/` — Database client singleton (`prisma.ts`).
- `middlewares/` — Cross-cutting Express middlewares (`authenticate`, `authorize`, `validate`, `authRateLimiter`, `apiRateLimiter`, `excelUpload`, `errorHandler`, `notFoundHandler`).
- `shared/` — Cross-module `enums/`, `exceptions/` (`AppError` subclasses), `types/`, and `utils/` (`asyncHandler`, `sha256`, `password.util`, `token.util`, `username.util`, `excel.util`). **Never** place module-specific business logic in `shared/`, and **never** duplicate `shared/` utilities inside `modules/`.
- `modules/<feature>/` — Domain-scoped folders:
  - `routes/` — Express router wiring middlewares, validation, and controller handlers.
  - `controllers/` — HTTP request/response handling only (wrapped with `asyncHandler`).
  - `services/` — Business rules, transactions, and audit logging.
  - `repository/` — Prisma database queries only.
  - `schemas/` — Zod request validation schemas.
  - `types/` — Feature DTOs and input/output interfaces.

---

## 3. Frontend Architecture (`apps/web`)
- **Strict Theme Compliance**: Use only the colors, typography, spacing, and sharp-edge (`0px` / `rounded-none`) rules defined in `src/constants/theme.ts` and `src/app/globals.css` (`#48B5E8` brand, `#279FD8` hover, `#3A5578` accent/sidebar, `#F2F2F2` background, `#E2E8F0` border, `#DC2626` error). Never introduce off-theme colors or rounded corners.
- **Mobile-First Design**: Design layouts and grids mobile-first (`grid-cols-1`, `sm:`, `md:`, `lg:`).
- **Directory Structure**:
  - `app/(auth)/` & `app/(dashboard)/` — Next.js App Router route groups and thin page wrappers.
  - `components/layout/` — Layout-only components (`DashboardShell`, `DashboardSidebar`, `DashboardHeader`, `UserMenu`).
  - `components/ui/` — Base shadcn/Base UI primitives.
  - `constants/` — `routes.ts`, `endpoints.ts`, `roles.ts`, `navigation.ts`, `theme.ts`.
  - `lib/` — `apiClient.ts` (HTTP-only credentials + single-flight refresh) and `queryClient.ts`.
  - `stores/` — Zustand stores (`useAuthStore`, `useUiStore`).
  - `hooks/` — Reusable global hooks (`useDebounce`, `useIsMobile`).
  - `shared/` — Reusable cross-feature components (`TableToolbar`, `FilterMenu`, `FilterSelect`, `SearchHighlight`, `SortableTableHead`, `LoadingButton`, `FormField`, `ErrorAlert`, `PageSkeleton`, `Breadcrumbs`, `ComingSoonCard`, `CurrentYear`), shared `types/`, and `utils/` (`getFriendlyErrorMessage`, `notify`, `extractZodFieldErrors`).
  - `features/<feature>/` — Feature-scoped `components/`, `hooks/`, `schemas/`, `services/`, and `types/`.
- **Mandatory Component Reuse**: Always reuse `TableToolbar`, `FilterMenu`, `FilterSelect`, `SearchHighlight`, `SortableTableHead`, `LoadingButton`, `FormField`, `ErrorAlert`, and `PageSkeleton` for tables, filters, search, and forms.

---

## 4. Verification & Git Workflow
1. **Branching**: Always work on a dedicated feature branch:
   ```powershell
   git checkout -b feature/<feature-name>
   ```
2. **Pre-Commit Checks**: Verify typecheck, lint, and build pass with zero errors before committing:
   - API: `npm run typecheck --workspace=apps/api` and `npm run build --workspace=apps/api`
   - Web: `npm run lint --workspace=apps/web` and `npm run build --workspace=apps/web`
3. **Sync Before Pushing**:
   ```powershell
   git fetch origin
   git merge origin/dev
   ```
   - Resolve any merge conflicts locally without breaking or altering other modules' functionality.
   - Re-run `lint` and `build` after resolving conflicts, then commit and push.
