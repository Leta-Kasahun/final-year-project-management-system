# FYPMS — Complete End-to-End System Walkthrough (Click-by-Click Guide)

This guide walks you through the **entire Final Year Project Management System (FYPMS)** from scratch—which account to sign in with, which button to press, what screen or status you get back, and **what each state means** in the academic workflow.

---

## 0. Before You Start (Start Database, Seed & Servers)

From `final-year-project-management-system/`:

```powershell
# 1. Apply migrations & generate Prisma client
npm exec --workspace=apps/api -- prisma migrate dev
npm run prisma:generate --workspace=apps/api

# 2. Seed core accounts + demo data across all modules
npm run db:seed --workspace=apps/api

# 3. Start backend (http://localhost:5000) and frontend (http://localhost:3000)
npm run dev
```

Open **`http://localhost:3000/login`** in your browser.

---

## Accounts Quick Reference (Who Logs In Where)

| Who | Username | Password | Role | What They Do in the Walkthrough |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `superadmin` | `Admin@1234` | `SUPER_ADMIN` | Creates staff/committee accounts (`Department Head`, `Advisor`, `Examiner`, `Proposal Committee`) |
| **Dept Head** | `depthead` | `Dept@1234` | `DEPARTMENT_HEAD` | Provisions students, creates cycles, builds 3–5 member groups, assigns leaders/advisors, reviews weekly reports, publishes final results |
| **New Student** | `newstudent` | `newstudent#` | `STUDENT` | Tests mandatory first-login setup (`/first-login-setup`) |
| **Group Alpha Leader** | `student1` | `Student@1234` | `STUDENT` | Edits Round 2 title draft, uploads PDF, submits 3 titles, manages tasks & SRS |
| **Group Alpha Member** | `student2` | `Student@1234` | `STUDENT` | Verifies read-only member access on title drafts |
| **Group Beta Leader** | `student4` | `Student@1234` | `STUDENT` | Has a `SUBMITTED` title round & `PENDING_REVIEW` proposal ready for committees |
| **Group Gamma Leader** | `student7` | `Student@1234` | `STUDENT` | Already has an approved title, approved proposal, approved SRS, completed defense & published result |
| **Examiner** | `examiner1` | `Examiner@1234` | `EXAMINER_COMMITTEE` | Approves/rejects 3-title rounds, grades defenses (30/30/20/20), finalizes results, handles appeals |
| **Proposal Reviewer** | `proposal1` | `Proposal@1234` | `PROPOSAL_COMMITTEE` | Approves, rejects, or requests revision on proposals |
| **Advisor** | `advisor1` | `Advisor@1234` | `ADVISOR` | Reviews group workspace/tasks, submits weekly reports & student evaluations |

---

## Step 1 — Super Admin Creates Staff & Committee Accounts (`superadmin`)

1. On `/login`, enter **`superadmin`** / **`Admin@1234`** and click **Login**.
   - **What you get:** Redirected to `/dashboard/admin` (**User Management** & **Reporting & Dashboards** cards).
2. Click **Open Users** (or **User Management** in the left sidebar -> `/dashboard/users`).
3. Click **New User**.
   - Fill **First Name**, **Last Name**, optional **Email**, **Role** (`DEPARTMENT_HEAD`, `ADVISOR`, `EXAMINER_COMMITTEE`, or `PROPOSAL_COMMITTEE`), and optional **Username**.
   - Click submit.
   - **What you get:** A credentials modal showing the **Username** and auto-generated **Temporary Password**.
   - **What this means:** The account exists in the system, and because `firstLoginCompleted = false`, that person will be forced to set their own password on first login before accessing any protected page.
4. *(Optional)* Click the **`⋮` Action** menu on any user row to **Edit**, **Assign Role**, **Reassign Role**, **Reset Password**, or **Activate / Deactivate**.

---

## Step 2 — Department Head Provisions Students (`depthead`)

1. Log out (bottom of left sidebar -> **Logout**), then sign in as **`depthead`** / **`Dept@1234`**.
   - **What you get:** Redirected to `/dashboard/department-head` (**Academic Administration**).
2. Click **Student Provisioning** in the sidebar (`/dashboard/provisioning`).
3. You have two ways to create student accounts:
   - **Single Student:** Click **New Student** -> enter student details -> submit -> you get the student's **initial username** and **temporary password**.
   - **Bulk Excel Import:** Click **Import** -> download the `.xlsx` template -> fill student rows -> upload -> you get a summary of created students and initial credentials.
   - **What this means:** Every imported user automatically gets both a `User` (`STUDENT`) and a `Student` profile record, ready to be registered in an academic cycle.

---

## Step 3 — New Student Completes First-Login Setup (`newstudent`)

1. Log out and sign in as **`newstudent`** / **`newstudent#`**.
   - **What you get:** Instead of `/dashboard/student`, you are immediately redirected to **`/first-login-setup`** (**Account Setup**).
   - **What this means:** Newly provisioned users are blocked by `requireFirstLoginComplete` until they claim a unique username, university student ID, and personal password.
2. Fill **Temporary Password** (`newstudent#`), **New Username** (e.g., `sara.new`), **Student ID** (e.g., `UGR/2001/14`), and **New Password** (min 8 chars), then submit.
   - **What you get:** Redirected into `/dashboard/student`—the account is now active and unlocked.

---

## Step 4 — Department Head Sets Up Cycle, Groups, Leader & Advisor (`depthead`)

1. Sign back in as **`depthead`** / **`Dept@1234`**.
2. Open **Academic Cycles** (`/dashboard/academic/cycles`):
   - Tab **Create Academic Cycle**: Enter cycle **Name** (e.g., `2027/2028 Academic Year`), **Start Date**, and **End Date** -> submit.
   - Tab **Register Student**: Select an `AcademicCycle` and a `Student` -> submit.
   - **What this means:** A student can only join a project group in a cycle after being registered in that cycle (`StudentRegistration`).
3. Open **Project Groups** (`/dashboard/academic/groups`):
   - **Create Project Group**: Enter a **Group Name**, choose the **Academic Cycle**, select **3 to 5 registered students** (enforced by `BR-01`), and submit.
   - **Manage Project Groups**:
     - Select a group to **Add Member** (max 5) or **Remove Member** (blocked if active members would drop below 3).
     - Click **Set Leader** on one member -> marks `isLeader = true` (required because only the group leader can edit/submit titles and upload SRS documents).
     - Select an advisor (`advisor1` or `advisor2`) and save -> assigns the active `AdvisorAssignment`.
   - **Group Overview**: View all groups, their active members, leader badge, and assigned advisor.

---

## Step 5 — Three-Title Submission & Examination (`student2` -> `student1` -> `examiner1`)

### 5A. Verify Non-Leader Read-Only Access (`student2`)
1. Log out and sign in as **`student2`** / **`Student@1234`** (a regular member of **Group Alpha (SE-G1)**).
2. Click **Project Titles** (`/dashboard/student/titles`).
   - **What you get:** You see badge **`Group Member (Read-Only)`**, the banner *"Only your designated group leader can edit drafts, upload PDFs, or submit the 3-title round"*, Round 2 draft inputs disabled, and **Round 1 (`All Rejected`)** in **Submission & Decision History** with Examiner feedback.
   - **What this means:** Group members can inspect everything, but only the leader can mutate drafts or submit (`isLeader` guard).

### 5B. Group Leader Drafts, Uploads PDFs & Submits (`student1`)
1. Sign in as **`student1`** / **`Student@1234`** (designated leader of **Group Alpha**).
2. Open **Project Titles** (`/dashboard/student/titles`).
   - **What you get:** Badge **`Group Leader`**, and **Round 2** is open in **`Draft`** with Title Options 1 & 2 pre-filled and PDFs attached.
3. Fill **Title Option 3** -> enter a distinct **Project Title** and **Description / Scope**, then click **Upload PDF** and pick any valid `.pdf` file (≤ 10 MB).
   - **What you get:** The file card displays the filename, size, **View**, and **Download** buttons. *(Uploading a non-PDF or duplicate title immediately shows a validation error.)*
4. Click **Save Draft** (optional), then click **Submit 3 Titles for Examination**.
   - **What you get:** Round status badge changes from **`Draft`** to **`Submitted`**, and a blue notice explains edits are locked while pending Examiner review.
   - **What this means:** All 3 distinct titles + descriptions + PDFs are locked in for `EXAMINER_COMMITTEE` review.

### 5C. Examiner Committee Examines & Decides (`examiner1`)
1. Sign in as **`examiner1`** / **`Examiner@1234`**.
2. Click **Title Examination** (`/dashboard/examiner/titles`).
   - **What you get:** Queue table showing **Group Beta (SE-G2) — Round 1 (`Submitted`)** (plus Group Alpha's Round 2 if you submitted it, and Group Gamma's `Title Approved`).
3. Click **Examine** on **Group Beta (SE-G2) — Round 1**.
   - **What you get:** The round automatically moves to **`Under Review`** and opens the **Title Round Examination** dialog showing all 3 options side-by-side with **View** / **Download** PDF buttons and any prior rejected rounds below.
4. Test either outcome:
   - **To Approve 1 Title:** Leave **Approve One Title** selected -> click **Select This Title** on one of the 3 cards (it highlights green as **Selected for Approval**) -> optionally add per-title comments or round feedback -> click **Confirm Title Approval**.
     - **What you get:** Round status becomes **`Title Approved`** (`APPROVED_TITLE_SELECTED`). That group can no longer submit new title rounds, and Proposal submission unlocks.
   - **To Reject All 3:** Click **Reject All Three** -> enter mandatory **Round Decision Feedback** (and optional per-title comments) -> click **Confirm Reject All Three**.
     - **What you get:** Round status becomes **`All Rejected`** (`ALL_REJECTED`). When that group's leader logs back in, they can start **Round 2** while Round 1 stays permanently in **Submission & Decision History**.
5. *(Check Monitoring & Advisor Visibility)*:
   - **`depthead`** -> **Title Monitoring** (`/dashboard/academic/titles`) shows every group's latest round, status, and approved title.
   - **`advisor1`** -> **My Groups** (`/dashboard/my-groups`) shows each assigned group's **Approved Project Title** + PDF **View/Download** (check **Group Gamma**!).

---

## Step 6 — Proposal Submission & Committee Review (`student4` / `student7` -> `proposal1`)

1. Sign in as **`proposal1`** / **`Proposal@1234`** and click **Proposal Review** (`/dashboard/proposals/review`).
   - **What you get:** List of proposals in `PENDING_REVIEW` (including pre-seeded **Group Beta** `beta-proposal-v1.pdf`).
2. Open the proposal and use the **Submit Review** form:
   - Choose **`Approve`** -> click **Submit Review**: Proposal becomes `APPROVED`, unlocking SRS upload in Project Workspace.
   - Choose **`Request Revision`** -> fill **Required Corrections** -> click **Submit Review**: Proposal becomes `REVISION_REQUESTED`.
   - Choose **`Reject`** -> click **Submit Review**: Proposal becomes `REJECTED`.
3. *(Student Revision View)*: Sign in as **`student4`** (or **`student7`** to inspect an already-approved 2-version proposal) -> click **My Proposal** (`/dashboard/proposals/my-proposal`). If `REVISION_REQUESTED`, upload a new PDF version (`v2`, `v3`...); all prior versions and review comments stay visible in history.

---

## Step 7 — Project Workspace: SRS Upload & GitHub URL (`student7` -> `advisor1` / `depthead`)

1. Sign in as **`student7`** / **`Student@1234`** (Group Gamma, which has an approved proposal) and open **Project Workspace** (`/dashboard/workspace`).
   - **What you get:** **SRS Document** card (showing pre-seeded v1 & v2 `APPROVED` SRS PDFs with **View / Download**) and **GitHub Repository** card (`https://github.com/fypms-demo/group-gamma-fypms`).
2. As the group leader (`student7`), you can upload a new SRS `.pdf` version (≤ 20 MB) or update the GitHub repository URL (`https://github.com/...`).
   - **What this means:** Notice if a group does **not** yet have an approved proposal, SRS upload stays locked (`canUpload = false`) per `BR-10`. And the system stores only the repository URL—never GitHub passwords or tokens (`BR-19`).
3. Sign in as **`advisor1`** -> **Group Workspace** (`/dashboard/advisor/workspace`) or **`depthead`** -> **Workspace Monitoring** (`/dashboard/academic/workspace`) to inspect SRS version history and open the GitHub link.

---

## Step 8 — Task Planning & Advisor Feedback (`student1` -> `advisor1`)

1. Sign in as **`student1`** / **`Student@1234`** -> open **Task Planning** (`/dashboard/tasks`).
   - **What you get:** Task list for Group Alpha showing 3 pre-seeded tasks (`COMPLETED`, `IN_PROGRESS`, `NOT_STARTED`), filterable by group, status, priority, deadline (`Overdue Only`), and reporting week.
2. Click **New Task** -> enter title, description, reporting week, deadline, priority, and assign group members -> submit.
   - **What you get:** Task appears in the table. Click a task to open its detail dialog, update status (`Not Started` -> `In Progress` -> `Blocked` -> `Completed`), or post a **Progress Update** (percentage + note).
3. Sign in as **`advisor1`** / **`Advisor@1234`** -> open **Task Planning** (`/dashboard/tasks`), click a task, and post **Advisor Feedback** -> students immediately see the advisor's guidance on that task.

---

## Step 9 — Weekly Supervision Reports & Dept Head Review (`advisor1` -> `depthead`)

1. Sign in as **`advisor1`** / **`Advisor@1234`** -> open **Weekly Supervision** (`/dashboard/advisor` or `/dashboard/supervision`).
   - **What you get:** Assigned group cards, supervision summary stats, and the weekly reports table (Group Alpha Week 1 `Reviewed` and Week 2 `Submitted`).
2. Click **New Report** -> select a group and reporting week (e.g., Week 3), fill accomplishments, incomplete work, challenges, recommendations, overall assessment (`ON_TRACK` / `NEEDS_ATTENTION` / `AT_RISK`), and enter individual **Student Evaluations** (feedback + optional rating) -> save as **`Draft`**, then click **Submit**.
   - **What you get:** Report status changes from **`Draft`** to **`Submitted`**.
3. Sign in as **`depthead`** / **`Dept@1234`** -> open **Weekly Supervision** (`/dashboard/supervision`) -> click **Week 2 (`Submitted`)** -> enter **Review Comments** -> click **Mark Reviewed**.
   - **What this means:** Report transitions to **`Reviewed`**, locking advisor edits while keeping full history visible on `/dashboard/department-head`.

---

## Step 10 — Final Defense, 30/30/20/20 Grading & Result Publication (`examiner1` -> `depthead` -> `student7`)

### 10A. Schedule & Grade Defense (`examiner1` or `depthead`)
1. Sign in as **`examiner1`** / **`Examiner@1234`** -> open **Final Defense & Grading** (`/dashboard/examiner/defense`).
   - **What you get:** Defense queue showing **Group Gamma (`Completed`)** and **Group Alpha (`Scheduled`)**.
2. To schedule a new defense: click **New Defense Record** -> pick an eligible group, examiner, date/time, and venue -> submit.
3. Click **Group Alpha (`Scheduled`)** (or **Group Gamma (`Completed`)**) to open **Defense Grading**:
   - Download the group's SRS directly from the dialog if needed.
   - Enter marks for each student across the 4 components (`BR-15`):
     - **Documentation** (0–30)
     - **Implementation** (0–30)
     - **Proposal** (0–20)
     - **Individual** (0–20)
   - Click **Save Draft** (`DRAFT`) or **Submit Grades** (`SUBMITTED`, total out of `100` calculated automatically).

### 10B. Ingest, Validate, Finalize & Publish Results (`examiner1` -> `depthead`)
1. As **`examiner1`**, open **Result Management** (`/dashboard/examiner/results`).
   - **What you get:** Summary cards and table of `FinalResult` records (including Group Gamma's 3 student results: 2 `PUBLISHED`, 1 `FINALIZED`).
   - If you submitted new defense grades in 10A, use the **Ingest Grades** panel to pull them into `FinalResult` (`DRAFT`), click **Validate** / adjust **Individual Mark** if needed, then click **Finalize** -> status becomes **`FINALIZED`**.
2. Log in as **`depthead`** / **`Dept@1234`** -> open **Result Monitoring** (`/dashboard/department-head/results`).
   - Click **Publish** on any **`FINALIZED`** result (such as `student9`'s result in Group Gamma) or use **Batch Publish** -> status becomes **`PUBLISHED`**.
   - **What this means:** Students can **only** see results once they reach **`PUBLISHED`** (`DRAFT` and `FINALIZED` stay hidden from students).

### 10C. Student Views Official Results (`student7`)
1. Sign in as **`student7`** / **`Student@1234`** -> click **My Results** (`/dashboard/student/results`).
   - **What you get:** Card displaying the project title, student ID, **`PUBLISHED`** badge, mark breakdown (`Documentation / 30`, `Implementation / 30`, `Proposal / 20`, `Individual / 20`), and total mark out of `100`.

---

## Step 11 — Post-Defense Appeals, Notifications & Department Reports

### 11A. Post-Defense Appeals (API `/api/v1/appeals`)
*(Seeded demo records already include 2 decided appeals + PDF evidence + 2 `ResultRevision` rows for Group Gamma.)*
- A student with a `SUBMITTED` grade on a `COMPLETED` defense submits `POST /api/v1/appeals` (+ optional `POST /api/v1/appeals/:appealId/document` PDF).
- `examiner1` updates status (`UNDER_REVIEW`), records `POST /api/v1/appeals/:appealId/decision`, and if accepted authorizes `POST /api/v1/appeals/:appealId/revision`—creating an auditable `ResultRevision` while preserving `originalScore`.

### 11B. Department Reports & CSV/XLSX Exports (`/dashboard/reports/*`)
1. Sign in as **`depthead`**, **`superadmin`**, **`advisor1`**, **`examiner1`**, **`proposal1`**, or **`student1`**.
2. Open any permitted report in the sidebar:
   - **Department Overview** (`/dashboard/reports`) — `depthead`, `superadmin`
   - **Group Progress** (`/dashboard/reports/group-progress`) — `depthead`, `superadmin`, `advisor1`
   - **Student Performance** (`/dashboard/reports/student-performance`) — `depthead`, `superadmin`, `advisor1`, `student1`
   - **Advisor Workload** (`/dashboard/reports/advisor-workload`) — `depthead`, `superadmin`, `advisor1`
   - **Submissions & Approvals** (`/dashboard/reports/submissions`) — `depthead`, `superadmin`, `examiner1`, `proposal1`
3. Filter by **Academic Cycle** or date range and click **Export CSV** or **Export Excel** to download the filtered dataset.
