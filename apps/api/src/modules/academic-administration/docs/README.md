# Academic Administration Module

## Responsibility

The Module 2 API owns academic cycle creation, student cycle registration, project group management, membership rules, leader assignment, advisor assignment, and role-filtered group retrieval.

The backend mirrors the Identity and Access Management module pattern:
named controller, service, repository, route, schema, and type modules with barrel exports.

## Layering

- `routes/`: Express route definitions, authentication, authorization, and Zod validation.
- `controllers/`: HTTP request/response handling only.
- `services/`: Module 2 business rules and service orchestration.
- `repository/`: Prisma reads and transactions.
- `schemas/`: API request validation and inferred input types.
- `services/academic-cycle.service.ts`: Academic cycle business rules.
- `services/student-registration.service.ts`: Student cycle registration rules.
- `services/project-group.service.ts`: Group, member, and leader rules.
- `services/advisor-assignment.service.ts`: Advisor assignment rules.
- `repository/academic-cycle.repository.ts`: Academic cycle Prisma operations.
- `repository/student-registration.repository.ts`: Registration and student profile queries.
- `repository/project-group.repository.ts`: Project group and membership Prisma operations.
- `repository/advisor-assignment.repository.ts`: Advisor assignment Prisma operations.

## API

Base path: `/api/v1/academic`

- `GET /cycles`
- `POST /cycles`
- `POST /registrations`
- `GET /groups`
- `POST /groups`
- `POST /groups/:id/members`
- `DELETE /members/:memberId`
- `PATCH /groups/:id/members/:memberId/leader`
- `PUT /groups/:id/advisor`

## Confirmed Rules

- End dates must be after start dates.
- Group names require at least 2 characters.
- Groups require 3 to 5 registered students.
- Duplicate active membership is prohibited.
- Removing a member is prohibited at 3 active members.
- Adding a member is prohibited above 5 active members.
- A student must be registered in the selected cycle.

## Testing

Run:

```powershell
npm test --workspace=apps/api
```

The test suite validates the Zod boundary cases for academic cycles, registrations, group size, duplicate student selection, and UUID inputs.

