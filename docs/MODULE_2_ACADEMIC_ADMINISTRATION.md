# Module 2: Academic Administration and Group Management

## 1. Introduction

Module 2 manages academic cycles, student cycle registrations, project groups, group membership, group leaders, and advisor assignments for the Final Year Project Management System. It builds on the authentication and role management implemented in Module 1.

## 2. Module Scope

Included:
- Academic cycle creation and listing.
- Student registration in an academic cycle.
- Project group creation for 3 to 5 registered students.
- Active member addition and removal.
- Group leader assignment.
- Advisor assignment and reassignment.
- Role-filtered group display.

Out of scope:
- Proposal, supervision, submission, and examination workflows.
- Automatic leader election.
- Automatic advisor matching.
- Group grade management.

## 3. Architecture

The backend follows `apps/api/src/modules/<feature>/{routes,controllers,services,repository,schemas,types}` and uses the shared authentication, authorization, validation, and error middleware. Module 2 currently uses the existing monolithic `index.ts` convention for each layer.

The frontend follows the feature-based structure under `apps/web/src/features/academic-administration`, with React Query hooks, a typed API service, and thin route pages. Shared UI components are reused for forms, filters, notifications, loading states, and errors.

## 4. Database Design

Relevant models are defined in `apps/api/prisma/schema.prisma`:
- `AcademicCycle`
- `StudentRegistration`
- `ProjectGroup`
- `GroupMember`
- `AdvisorAssignment`
- `Student`
- `Advisor`

Confirmed constraints:
- A student can be registered once per academic cycle.
- A group belongs to one academic cycle.
- A group must contain 3 to 5 active members.
- An active member cannot be duplicated in a group.
- A student can have only one active membership in an academic cycle.
- A group can have only one active advisor assignment.
- An active member row remains identifiable by `leftAt: null`.

The academic administration migration also creates the partial unique indexes for active memberships and active advisor assignments.

## 5. Backend Implementation

Base path: `/api/v1/academic`

| Method | Endpoint | Authorization | Purpose |
|---|---|---|---|
| GET | `/cycles` | Authenticated users | List cycles |
| POST | `/cycles` | Department head | Create a cycle |
| POST | `/registrations` | Department head | Register a student |
| GET | `/groups` | Department head, student, advisor | List role-visible groups |
| POST | `/groups` | Department head | Create a group |
| POST | `/groups/:id/members` | Department head | Add a member |
| DELETE | `/members/:memberId` | Department head | Remove a member |
| PATCH | `/groups/:id/members/:memberId/leader` | Department head | Assign a leader |
| PUT | `/groups/:id/advisor` | Department head | Assign or reassign an advisor |

Zod validates request bodies and route parameters. Controllers handle HTTP responses, services enforce business rules, and repositories execute Prisma operations and transactions.

## 6. Frontend Implementation

Academic cycle, group management, and personal group screens use:
- `Button`
- `Input`
- `FormField`
- `LoadingButton`
- `ErrorAlert`
- `FilterSelect`
- `notify`
- `useUsers` for student and advisor data

React Query owns cycle and group data caching. Mutations invalidate the relevant academic query keys after success.

## 7. Business Rules

Confirmed:
- Cycle names must contain 2 to 100 characters.
- The end date must be after the start date.
- Group names must contain 2 to 100 characters.
- A group requires 3 to 5 students.
- A student must be registered in the selected cycle before joining a group.
- A duplicate student registration or active membership is rejected.
- A group cannot be reduced below 3 active members.
- A group cannot exceed 5 active members.
- A new leader must be an active member of the selected group.
- A user can have one active membership in a cycle.

Unresolved:
- Whether overlapping academic cycles are prohibited.
- Whether cycle names must be permanently unique.
- Whether removal of a leader requires automatic reassignment.

## 8. User Workflows

1. A department head creates an academic cycle.
2. The department head registers eligible students in the cycle.
3. The department head creates a group with 3 to 5 registered students.
4. Members can be added until the group reaches five.
5. Members can be removed while at least three remain.
6. The department head assigns or changes the leader.
7. The department head assigns or reassigns an advisor.
8. Students and advisors view groups assigned to them.

## 9. Testing

Executed:
- API lint: passed.
- Web lint: passed.
- API typecheck: passed.
- Web typecheck: passed.
- API build: passed.
- Web production build: passed.
- Prisma validation: passed.

Blocked:
- API Jest tests because the repository's Jest script has no installed `jest` executable or test files.
- Frontend unit tests because no established frontend test framework or test files are present.
- Live end-to-end workflows because no database-backed test environment or running application was available during verification.

## 10. Setup and Execution

```powershell
npm install
npm run prisma:generate --workspace=apps/api
npm run db:migrate --workspace=apps/api
npm run dev --workspace=apps/api
npm run dev --workspace=apps/web
```

Verification commands:

```powershell
npm run lint --workspace=apps/api
npm run lint --workspace=apps/web
npm run typecheck --workspace=apps/api
npx tsc --noEmit -p apps/web/tsconfig.json
npm run prisma:validate --workspace=apps/api
npm run build --workspace=apps/api
npm run build --workspace=apps/web
```

## 11. Known Issues and Limitations

- Cycle and overlap uniqueness rules remain unresolved beyond exact-name duplicate detection.
- No automated tests are committed for Module 2.
- Live database workflows were not executed.
- Some existing module components are large and can be split into smaller feature components in a later refactor.

## 12. Conclusion

Module 2 follows the existing monorepo architecture, uses shared UI and API patterns, applies role restrictions, and enforces the confirmed 3-to-5 member and registration constraints. Remaining behavior questions and automated test infrastructure should be resolved before final production acceptance.
