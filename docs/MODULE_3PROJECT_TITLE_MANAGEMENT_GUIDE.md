# Module 3: Project Title Management & Examination — Feature Guide & Walkthrough

> **Module:** Project Title Management & Examination (`project-title-managment-examination`)  
> **Related Docs:**  
> - [Backend Technical Documentation](../apps/api/src/modules/project-title-managment-examination/docs/README.md)  
> - [Frontend Technical Documentation](../apps/web/src/features/project-title-managment-examination/docs/README.md)  
> - [Requirements Specification](./Final_Year_Project_Management_System_Requirements.pdf)

---

## 1. Feature Overview

Module 3 manages the **first academic approval gate** for every active Final Year Project group: turning a newly formed `ProjectGroup` into a group with an **officially approved project title** (unlocking Proposal submission in downstream modules).

### Core Domain Rules
- **3-Title Rounds (`BR-05`):** Every submitted round must contain **exactly 3 distinct** project titles, each with its own description and **`.pdf` concept paper (max 10 MB)**.
- **Group Leader Ownership:** Only the designated active group leader (`GroupMember.isLeader = true`) can create/edit drafts, upload or replace PDFs, and submit rounds. Other active group members have read-only visibility into their own group's drafts, decisions, and history.
- **Draft Workflow:** Leaders can save partial progress (`DRAFT`), edit or swap titles, and replace PDFs before locking the round into `SUBMITTED`.
- **Examiner Committee Review (`BR-06`):** The `EXAMINER_COMMITTEE` reviews submitted rounds and records one immutable decision (`TitleDecision`):
  - **`APPROVED`:** Selects **1 of the 3** titles from that round (`APPROVED_TITLE_SELECTED`). The winning title becomes `APPROVED`, the other two become `REJECTED`, and no further title rounds can be submitted by that group.
  - **`REJECTED_ALL`:** Rejects all 3 titles with mandatory overall feedback (and optional per-title comments), transitioning the round to `ALL_REJECTED` so the group leader can submit a new round (`Round N + 1`).
- **History & Privacy (`BR-17`, `BR-18`):**
  - All rounds, titles, PDFs, per-title comments, reviewer identities, and timestamps are preserved permanently.
  - Students cannot view or download another group's titles or PDFs.
  - Advisors and the Proposal Committee only gain access to the group's **approved** title (the Proposal Committee cannot view rejected/unchosen title PDFs).
  - Department Heads can monitor title status across all groups without acting as Examiner Committee.

### Round Status Lifecycle
```text
No Open Round ──(Leader saves draft)──► DRAFT
                                          │
          (Leader submits 3 distinct      │
           titles + descriptions + PDFs)  ▼
                                      SUBMITTED
                                          │
                       (Examiner opens)   ▼
                                     UNDER_REVIEW
                                      /        \
           (Approve 1 of 3)          /          \  (Reject all 3 + feedback)
                                    ▼            ▼
                 APPROVED_TITLE_SELECTED      ALL_REJECTED
                      (Final / Locked)             │
                                                   └──► Leader may start Round N + 1
```

---

## 2. Quick Setup & Demo Data

From the monorepo root (`final-year-project-management-system/`):

```powershell
# 1. Apply migrations & generate Prisma client
npm exec --workspace=apps/api -- prisma migrate dev
npm run prisma:generate --workspace=apps/api

# 2. Seed core accounts + Module 3 demo groups, rounds, decisions & sample PDFs
npm run db:seed --workspace=apps/api

# 3. Start backend (http://localhost:5000) & frontend (http://localhost:3000)
npm run dev --workspace=apps/api
npm run dev --workspace=apps/web
```

### Seeded Demo Accounts for Walkthrough

| Role | Username | Password | Seeded Module 3 State |
| :--- | :--- | :--- | :--- |
| **Student (Leader)** | `student1` | `Student@1234` | Leader of **Group Alpha (SE-G1)** — Round 1 (`ALL_REJECTED`) + Round 2 (`DRAFT` with 2/3 slots filled) |
| **Student (Member)** | `student2` | `Student@1234` | Non-leader member of **Group Alpha (SE-G1)** — Read-only view |
| **Examiner Committee** | `examiner1` | `Examiner@1234` | Sees **Group Beta (SE-G2)** Round 1 (`SUBMITTED`) ready to examine, plus Alpha & Gamma history |
| **Department Head** | `depthead` | `Dept@1234` | Sees all 3 groups in **Title Monitoring** (`DRAFT`, `SUBMITTED`, `APPROVED_TITLE_SELECTED`) |
| **Advisor** | `advisor1` | `Advisor@1234` | Assigned to Alpha, Beta, and Gamma — sees **Group Gamma**'s approved title & PDF in **My Groups** |
| **Student (Approved)** | `student7` | `Student@1234` | Leader of **Group Gamma (SE-G3)** — displays the Approved Project Title banner |

---

## 3. End-to-End Walkthrough

### Step 1 — Student Read-Only Member Check (`student2`)
1. Sign in as `student2` / `Student@1234` and open **Project Titles** (`/dashboard/student/titles`).
2. Confirm you see **Group Alpha (SE-G1)** with badge **Group Member (Read-Only)**.
3. Inspect **Round 1 (`All Rejected`)** in **Submission & Decision History**, including per-title rejection comments and **View / Download** PDF actions.
4. Notice the Round 2 draft fields are read-only because only the group leader can edit or submit.

### Step 2 — Group Leader Draft, PDF Upload & Submission (`student1`)
1. Sign in as `student1` / `Student@1234` and navigate via **Student Workspace -> Manage Titles** (`/dashboard/student/titles`).
2. Review Round 1's rejection feedback, then notice Round 2 is already in **`Draft`** with Options 1 and 2 populated.
3. Fill **Title Option 3** (title + description), upload a valid **`.pdf` (≤ 10 MB)**, and click **Save Draft** (or **Submit 3 Titles for Examination**).
4. Confirm Round 2 transitions to **`Submitted`** and editing locks while Examiner review is pending.

### Step 3 — Examiner Committee Examination (`examiner1`)
1. Sign in as `examiner1` / `Examiner@1234` and open **Title Examination** (`/dashboard/examiner/titles`).
2. Locate **Group Beta (SE-G2) — Round 1 (`Submitted`)** (or Group Alpha's newly submitted Round 2) and click **Examine**.
3. Opening a `Submitted` round transitions it to **`Under Review`**.
4. **View** or **Download** each of the 3 PDFs side-by-side, optionally enter per-title comments, and choose either:
   - **Approve One Title** -> select 1 of the 3 options -> **Confirm Title Approval**, or
   - **Reject All Three** -> enter mandatory feedback -> **Confirm Reject All Three**.

### Step 4 — Department Head Monitoring & Advisor Visibility
1. Sign in as `depthead` / `Dept@1234` -> **Title Monitoring** (`/dashboard/academic/titles`) to filter/search all groups by title status (`Not Started`, `Draft`, `Submitted`, `Under Review`, `Title Approved`, `All Rejected`).
2. Sign in as `advisor1` / `Advisor@1234` -> **My Groups** (`/dashboard/my-groups`) to verify that **Group Gamma (SE-G3)** (and any newly approved group) displays its **Approved Project Title** and downloadable PDF.

---

## 4. Verification & Automated Test Commands

```powershell
# Backend unit, security, and workflow E2E tests (Vitest)
npm test --workspace=apps/api

# Frontend schema & UI helper tests (Vitest)
npm test --workspace=apps/web

# Typecheck, lint, and build checks
npm run typecheck --workspace=apps/api
npm run build --workspace=apps/api
npm run lint --workspace=apps/web
npm run build --workspace=apps/web
```
