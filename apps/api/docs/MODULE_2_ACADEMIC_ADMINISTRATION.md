# Module 2: Academic Administration API

## Purpose

The Academic Administration API provides academic cycle management, student cycle registration, project group management, group membership, group leader assignment, advisor assignment, and role-filtered group retrieval.

Base path: `/api/v1/academic`

## Architecture

The module follows the Identity and Access Management module convention:

- `routes/`: Express routing, authentication, authorization, and validation.
- `controllers/`: HTTP request and response handling.
- `services/`: Domain business rules.
- `repository/`: Prisma database operations and transactions.
- `schemas/`: Zod request schemas.
- `types/`: Module request and filter types.
- `docs/`: Module implementation and test documentation.

Domain services and repositories are separated:

- Academic cycles
- Student registrations
- Project groups and memberships
- Advisor assignments

The existing aggregate exports remain in `services/academic.service.ts` and the repository barrel exports so existing controllers and imports remain compatible.

## Routes

| Method | Route | Access |
|---|---|---|
| GET | `/cycles` | Authenticated users |
| POST | `/cycles` | Department head |
| POST | `/registrations` | Department head |
| GET | `/groups` | Department head, student, advisor |
| POST | `/groups` | Department head |
| POST | `/groups/:id/members` | Department head |
| DELETE | `/members/:memberId` | Department head |
| PATCH | `/groups/:id/members/:memberId/leader` | Department head |
| PUT | `/groups/:id/advisor` | Department head |

## Confirmed Business Rules

- Academic cycle end dates must be after start dates.
- Cycle and group names require at least 2 characters.
- A project group requires 3 to 5 active members.
- A student may not join a group more than once.
- A student must be registered in the group’s academic cycle.
- A group cannot add a sixth member.
- A group cannot remove a member while only three active members remain.
- A group leader must be an active member of that group.
- Advisor reassignment ends the previous active assignment.

## Database

Relevant Prisma models are `AcademicCycle`, `StudentRegistration`, `ProjectGroup`, `GroupMember`, `AdvisorAssignment`, `Student`, and `Advisor`.

Partial unique indexes enforce one active membership per student and cycle and one active advisor assignment per group.

## Testing

Run Module 2 API tests:

```powershell
npm test --workspace=apps/api
```

The current test suite validates Zod boundary and duplicate-selection behavior. See the [actual test report](../src/modules/academic-administration/docs/TEST_REPORT.md).

