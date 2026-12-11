# Academic Administration Frontend Feature

## Responsibility

This feature provides academic cycle management, student registration, project group management, group overview, and personal group views.

## Structure

- `components/`: Page-level UI workspaces.
- `hooks/`: React Query hooks and query-key conventions.
- `services/`: Module 2 API requests.
- `schemas/`: Zod validation for cycle, registration, and group forms.
- `types/`: Module 2 API and UI data contracts.
- `docs/`: Feature documentation and test report.
- `AcademicGroupsWorkspace.tsx`: Thin navigation shell for project group sections.
- `CreateProjectGroupSection.tsx`: Group creation responsibility.
- `ManageProjectGroupsSection.tsx`: Member, leader, and advisor management responsibility.
- `GroupOverviewSection.tsx`: Filtered group overview responsibility.

## Shared Component Usage

The feature uses shared `Button`, `Input`, `FormField`, `LoadingButton`, `ErrorAlert`, `FilterSelect`, and `notify` utilities instead of duplicating UI behavior.
App Router pages import workspaces through the feature barrel, matching the thin-page pattern used by other features.

## Validation

Browser validation is handled through Zod schemas and visible `ErrorAlert` components. Native form submissions do not rely on browser-default validation popups.

## Testing

Run:

```powershell
npm test --workspace=apps/web
```
