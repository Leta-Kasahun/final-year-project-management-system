# Module 10 — Phase 3, Part 3.4: Result Management and Finalization Workspace

## A. Overview

Module 10 now gives assigned examiners a place to validate draft marks, update the individual component and confirm finalization. Department Heads can monitor grading, check readiness and review history. The Express API owns grade calculation, assignment checks, transitions and history. The workspace uses the development-only mock repository through the existing REST API.

## B. Frontend architecture

The two App Router pages render the same feature entry point inside the existing dashboard layout. The feature uses the existing authenticated session and redirects supplied by the app. The feature gate waits for hydration and session resolution before mounting result queries. UI components call TanStack Query hooks, which call a typed service through the shared Axios client. The client already prefixes endpoints with `/api/v1` and handles credentialed requests and session refresh. Zod validates the individual mark input against the backend range.

## C. Pages and permissions

| Route | Required role | Available operations |
| --- | --- | --- |
| `/dashboard/examiner/results` | Examiner Committee | List assigned records, view details and history, validate, edit the individual mark on eligible drafts and finalize a validated draft |
| `/dashboard/department-head/results` | Department Head | List records in the provisional mock scope, view details and history and validate |

Both routes require a completed first login and a session with no pending mandatory password change. The dashboard proxy redirects unauthenticated direct visits to sign-in. Result navigation uses the existing sidebar and is restricted by development configuration, role and account setup. The Express API enforces API role and assignment restrictions.

## D. Components

| Component | Responsibility |
| --- | --- |
| `ResultWorkspaceAccess` | Development, hydration, session and role guard |
| `ResultManagementWorkspace` | Heading, breadcrumb, development notice, filter state, loading and errors, paging and selected result |
| `ResultSummaryCards` | Total, Draft and Finalized counts from authorized API queries using pagination totals |
| `ResultTableToolbar` | Debounced student search, status selection, exact cycle and group ID inputs and reset |
| `ResultTable`, `ResultStatusBadge`, `ResultPagination` | Scrollable results, row actions, status labels and shared controls for paging result rows and history |
| `ResultDetails`, `ResultInformation` | Accessible modal and detail panels showing student, group, project and defense IDs, status, versions and available finalization metadata |
| `GradeBreakdown` | Extends the Phase 2 component for nullable marks, validated draft totals and stored final totals |
| `FinalizationReadiness` | Server-provided blockers, validation errors and calculated total |
| `IndividualMarkDialog`, `FinalizeResultDialog` | Modal views for mark editing and explicit finalization confirmation, with request locking and version review |
| `ResultHistory` | Read-only events with recorded actor IDs, timestamps, before/after snapshots and paging |

## E. API integration

All paths below are relative to the shared client's configured `/api/v1` base URL. Success responses contain `{ success: true, data, message? }`. Errors contain `{ success: false, code, message, errors? }`. The collection endpoints return `{ items, total, page, limit, totalPages }` in `data`. Successful mock responses carry `X-Module10-Mode: mock` and `Cache-Control: no-store`.

| Method and path | Request | Data |
| --- | --- | --- |
| `GET /results` | `page`, `limit`, optional `search`, `status`, `academicCycleId`, `groupId` | Page of result records |
| `GET /results/:resultId` | Result ID | Result record |
| `POST /results/:resultId/validate` | Result ID, no body | `isReady`, `missingComponents`, `invalidComponents`, `invalidState`, `blockingReasons`, `calculatedTotal` |
| `PATCH /results/:resultId/individual-mark` | `{ individualMark, expectedVersion }` | Updated draft record |
| `POST /results/:resultId/finalize` | `{ expectedVersion }` | Confirmed finalized record |
| `GET /results/:resultId/history` | `page`, `limit` | Page of chronological events |

The result contract includes student name and identifier, project/group/cycle IDs, defense record ID, source and result versions, nullable component marks and total, status and lifecycle metadata. History items contain event ID, result ID, action, actor ID, timestamp, version, and previous and new snapshots. Missing marks display as an em dash. Zero displays as a scored mark. A complete draft may have a null stored total. The details view labels the readiness total as a draft total when the API supplies it.

The API accepts pages 1–1000, limits 1–100 and search strings up to 100 characters. The workspace defaults to 10 rows with selectable limits of 2, 5, 10, 25 and 50. The smallest size makes pagination available with the current fixtures. Collection changes can return a smaller last page, so the workspace corrects out-of-range pages. History uses 10 items per page. Express's route-level 404 for an unmounted result API is distinguished from a record-level 404.

## F. Workflows

An examiner can search by student name or ID and filter by exact academic cycle ID, group ID and status. From the result row, open details, validate, edit the individual mark or open history. Updating a mark refreshes the lists and history and reruns readiness on the updated record. After successful readiness, **Finalize result** opens the confirmation with the student, group, current status, marks and validated draft total. Cancel returns to details. Confirm sends the reviewed version and updates the UI after the API succeeds. The result becomes read-only and remains unpublished.

A Department Head can use the same listing, data filters, details, readiness and history. The service now permits Department Heads to run read-only validation. Edit and finalize operations still require an assigned examiner at the API.

## G. Server state and error recovery

The list, detail and history keys include the authenticated user ID and role. Result requests consume cancellation signals for obsolete reads. The workspace remounts on account changes and the existing logout flow clears TanStack Query. No result data is persisted in Zustand or local storage.

Readiness is a manually triggered mutation because the endpoint uses POST. The client associates a response with the displayed version after a fresh detail read. Changing the version or submitting an update invalidates readiness. Writes send the opening form's version, have no automatic retry and invalidate actor-scoped result, history and list caches on completion where appropriate. A version conflict or uncertain network/server outcome refreshes the detail. Affected write forms block resubmission and require review. The app displays Sonner success messages after server confirmation and reports errors inline.

## H. Mock-mode setup

Start the repository's existing auth database with its existing configuration and seeded development users. Run these commands from the repository root in separate terminals.

```bash
MODULE10_MOCK_MODE=true npm run dev --workspace=apps/api
NEXT_PUBLIC_MODULE10_MOCK_MODE=true npm run dev --workspace=apps/web
curl -i http://localhost:5000/health
```

Open `http://localhost:3000` and sign in with the existing `examiner1` or `depthead` seed account. The default API URL is `http://localhost:5000/api/v1`. An override uses the existing `NEXT_PUBLIC_API_URL` and includes `/api/v1` once. Both mock flags default to false. Enable them before starting their respective development servers. Next.js inlines public variables into the build, and the frontend's separate `NODE_ENV === "development"` guard disables result functionality in production even if the public flag was true at build time. The backend also independently checks its environment and its mock flag before mounting result routes. Backend process restart resets the fictional grades and history.

## I. UI and accessibility

The workspace uses the existing sharp-edge theme and dashboard. It reuses the toolbar, status filter select, form field, Phase 2 grading input, skeletons, error alerts, tables, breadcrumbs and Base UI modal and menu primitives. Pagination was implemented within the feature because prior screens use inline controls. Summary cards stack on narrow screens. The grading table has its own focusable horizontal scroll region. The modal scrolls within the viewport, has a programmatic title and description, contains tab focus and restores focus to the row action on close. Timestamps use East Africa Time.

## J. Verification

| Coverage | Method and outcome |
| --- | --- |
| Backend regression | 53 Module 10 tests passed, including the new Department Head validation regression. API lint, typecheck and build passed. |
| Frontend tests | Six Node tests using the repository's existing TypeScript loader passed. Coverage includes input validation, missing/zero formatting, status labels, permissions, identity and role cache isolation, conflict/404 classification and all six Axios requests. No component testing framework was installed. |
| Frontend static verification | Web lint, standalone TypeScript check and production build with the public flag set to true passed. |
| Live REST integration | Local health, seeded cookie login, all six endpoints, exact group and student-ID filters, record 404, mock/no-store headers, unauthenticated and unsupported access, and Department Head write denials were checked against Express and PostgreSQL auth. |
| Examiner browser flow | Signed in and listed assigned records, checked debounced search, status/cycle filters, no matches, malformed filter input, missing and zero marks, invalid mark input, successful update, history, posted a real stale version and verified refresh/review, canceled finalization, confirmed once despite a duplicate click, and verified read-only unpublished final state. |
| Department Head browser flow | Switched accounts via logout/login, paged forward and back, checked readiness and both populated and empty history, and verified edit and finalization controls were absent. |
| Access, connectivity and layout | Browser checked unsupported-role and first-login direct URLs with no grading requests, verified the first-login redirect, blocked result traffic to check the error and retry path, and checked scrolling bounds and dialog keyboard focus at 360, 768, 1024 and 1440 px. |
| Disabled mock flags | Chrome verified that disabling the frontend flag hides navigation, shows the unavailable state on direct access and sends no grading requests. A second development API with its mock flag disabled returned the actual Express route 404 and Chrome displayed the unavailable state. |
| Production guard | Both authenticated production page responses showed the workspace unavailable when built and started with the frontend flag set to true. |
| Remaining coverage | Full screen-reader and contrast audit, browser fixture with no authorized grading records, browser simulation of a lost write acknowledgement, browser history spanning multiple pages, cross-tab session changes, mandatory-password-change browser flow, and representative long upstream titles after those fields become available. |

Static verification commands run from the repository root.

```bash
npm run lint --workspace=apps/web
npm exec --workspace=apps/web -- tsc --noEmit --incremental false
NEXT_PUBLIC_MODULE10_MOCK_MODE=true npm run build --workspace=apps/web
npm run lint --workspace=apps/api
npm run typecheck --workspace=apps/api
npm run build --workspace=apps/api
git diff --check
```

Node tests use the existing loader with each workspace as the working directory.

```bash
cd apps/api
node --import ./node_modules/tsx/dist/loader.mjs --test src/modules/grade-calculation-result-publication/{repository,services,tests}/*.test.ts
```

```bash
cd apps/web
node --import ../api/node_modules/tsx/dist/loader.mjs src/features/grade-calculation-result-publication/utils/result-behavior.test.ts
node --import ../api/node_modules/tsx/dist/loader.mjs src/features/grade-calculation-result-publication/services/result.service.test.ts
```

### Shared entry points changed

- `apps/web/src/config/env.ts` reads the public setting and exposes the development guard.
- `apps/web/src/constants/routes.ts`, `navigation.ts` and `endpoints.ts` register routes, role-based navigation and REST paths.
- `apps/web/src/components/layout/DashboardSidebar.tsx` honors the new entries' account setup restriction.
- `apps/web/src/shared/components/TableToolbar.tsx` accepts a search label and maximum length.
- `apps/web/src/shared/components/FilterSelect.tsx` supports a named filter trigger with its current selection.
- `apps/web/src/components/ui/table.tsx` accepts attributes for its actual scrolling container.
- `apps/api/src/modules/grade-calculation-result-publication/services/result-validation.service.ts` permits read-only Department Head validation. The matching test was added to `result-finalization.service.test.ts`.

## K. Limitations

- Records and history exist in the backend process. Existing M01 authentication uses the development database. M02 and M08 grading integrations remain pending.
- The result API exposes IDs for cycle, group, project and defense records. It does not expose complete filter option catalogs, approved titles, examiner names, defense completion fields or source grading status. Filters accept exact IDs shown by the API. Validation reports applicable defense and source blockers.
- The global Incomplete count was omitted because collection data has no reliable count of missing marks and readiness blockers. No per-result readiness fan-out runs on the table.
- Finalization authority and individual mark ownership remain provisional. Decimal inputs follow backend bounds and are sent without frontend rounding. Academic precision, rounding, grading and publication policies still need departmental confirmation.
- Publication, student result viewing, appeals and academic notifications are future phases.

## L. Part 3.5 handoff

Repeat the browser matrix with seeded test fixtures for multiple history pages, an examiner with no assignments, lost write acknowledgements and cross-tab session transitions. Complete a screen-reader and contrast pass. Revisit department scoping, database transaction and audit boundaries and M08/M02 metadata contracts before enabling any production academic workflow. Keep the mock-only controls while those dependencies and policies are pending.
