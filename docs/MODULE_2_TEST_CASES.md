# Module 2 Test Cases

| Test ID | Module/Feature | Test Scenario | Preconditions | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|---|
| TC-AC-001 | Academic cycle | Create valid cycle | Department head is authenticated | Submit a cycle with valid name and date range | Name: 2026/2027; Start: 2026-09-01; End: 2027-06-30 | 201 response; cycle is visible | Not executed | Not Executed |
| TC-AC-002 | Academic cycle | Reject invalid date range | Department head is authenticated | Submit end date before or equal to start date | 2026-09-01 to 2026-09-01 | 400 validation error | Backend typecheck/build passed; live API not executed | Not Executed |
| TC-AC-003 | Academic cycle | Reject duplicate cycle name | Department head creates an existing-name cycle | Submit the existing cycle name | 2026/2027 | 409 conflict | Backend implementation added; live API not executed | Not Executed |
| TC-REG-001 | Registration | Register valid student | Cycle exists; valid student exists | Submit student and cycle IDs | Student ST001; Cycle 2026/2027 | 201; registration is stored | Not executed | Not Executed |
| TC-REG-002 | Registration | Reject duplicate registration | Student is already registered | Submit the same student and cycle | Existing registration | 409 conflict | Backend implementation uses conflict error; live API not executed | Not Executed |
| TC-REG-003 | Registration | Reject unknown cycle | Cycle ID does not exist | Submit unknown cycle | Random UUID | 404 academic cycle not found | Backend implementation added; live API not executed | Not Executed |
| TC-GRP-001 | Group creation | Create valid 3-member group | 3 students are registered in cycle | Submit group with 3 student IDs | Group Alpha; 3 IDs | 201; group and 3 memberships exist | Not executed | Not Executed |
| TC-GRP-002 | Group creation | Reject fewer than 3 members | 2 registered students available | Submit group with 2 IDs | Group Alpha; 2 IDs | 400 validation/business error | Zod and service enforce minimum; live API not executed | Not Executed |
| TC-GRP-003 | Group creation | Reject more than 5 members | 6 registered students available | Submit group with 6 IDs | Group Alpha; 6 IDs | 400 validation/business error | Zod and service enforce maximum; live API not executed | Not Executed |
| TC-GRP-004 | Group creation | Reject unregistered student | One selected student is not registered | Create group | 3 IDs, one unregistered | 400 unregistered member error | Live API not executed | Not Executed |
| TC-GRP-005 | Member | Reject duplicate active member | Student is already in group | Add the existing member | Existing student ID | 409 conflict | Backend precheck and transaction check added; live API not executed | Not Executed |
| TC-GRP-006 | Member | Add fourth and fifth member | Group has 3 or 4 active members | Add two registered students one at a time | Valid registered IDs | Both additions succeed | Live API not executed | Not Executed |
| TC-GRP-007 | Member | Reject sixth member | Group has 5 active members | Add another registered student | Valid registered ID | 400 maximum member error | Live API not executed | Not Executed |
| TC-GRP-008 | Member removal | Remove when 4 members exist | Group has 4 active members | Remove one member | Valid member ID | Member is marked left; 3 remain | Live API not executed | Not Executed |
| TC-GRP-009 | Member removal | Reject removal at minimum | Group has 3 active members | Remove one member | Valid member ID | 400 minimum member error | Live API not executed | Not Executed |
| TC-LDR-001 | Leader | Assign leader | Member belongs to group | Assign active member as leader | Valid group/member IDs | Only selected member is leader | Live API not executed | Not Executed |
| TC-LDR-002 | Leader | Change leader | Group has two active members | Assign a different member | Valid member IDs | Previous leader cleared; new leader set | Live API not executed | Not Executed |
| TC-LDR-003 | Leader | Reject inactive or foreign member | Member is left or belongs elsewhere | Attempt leader assignment | Invalid member IDs | 400 invalid member error | Live API not executed | Not Executed |
| TC-ADV-001 | Advisor | Assign advisor | Group and advisor exist | Submit advisor user ID | Valid advisor STADV001 | 201; active assignment stored | Live API not executed | Not Executed |
| TC-ADV-002 | Advisor | Reassign advisor | Group has an active advisor | Submit a different advisor | Valid advisor STADV002 | Previous assignment ends; new assignment begins | Live API not executed | Not Executed |
| TC-FLT-001 | Filtering | Filter groups by cycle | Groups exist in multiple cycles | Select a cycle filter | Valid cycle ID | Only matching cycle groups are returned | Live API not executed | Not Executed |
| TC-OVW-001 | Overview | View group overview | Authenticated department head | Open Group Overview | Existing groups | Cycle, members, leader, and advisor are displayed | Not executed | Not Executed |
| TC-ERR-001 | Error handling | Show independent section errors | Department head is on Manage section | Trigger a member action failure | Invalid member action | Error is shown for only the affected group | Implementation stores errors by group ID | Not Executed |
| TC-AUTH-001 | Authorization | Restrict cycle creation | Student or advisor is authenticated | POST `/academic/cycles` | Valid payload | 403 forbidden | Live API not executed | Not Executed |
| TC-AUTH-002 | Authorization | Restrict group mutation | Student or advisor is authenticated | POST or DELETE group endpoints | Valid payload | 403 forbidden | Live API not executed | Not Executed |
| TC-AUTH-003 | Authorization | Role-filtered group view | Student or advisor is authenticated | GET `/academic/groups` | Current user ID | Only assigned or active role-visible groups are returned | Live API not executed | Not Executed |
