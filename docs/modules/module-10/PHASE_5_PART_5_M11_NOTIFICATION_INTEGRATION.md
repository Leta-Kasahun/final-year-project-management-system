# Module 10 — Phase 5.5: M11 Notification Integration & Specification

**Document ID:** `M10-P5-005`  
**Module:** Module 10 — Grade Calculation & Result Publication  
**Branch:** `feature/grade-calculation-result-publication`  
**Status:** **BLOCKED — M11 UNAVAILABLE** (Documented M10-to-M11 Integration Specification; No Invented M11 Code)

---

## 1. Repository Audit Findings for Module 11 (`M11`)

Direct inspection of `apps/api/src/modules/` confirms that **no Module 11 (`notifications` / `announcements`) implementation exists**:
- Present modules: `academic-administration`, `advisor-supervision`, `final-defense-grading`, `grade-calculation-result-publication`, `identity-access-mngt`, `project-title-managment-examination`, `project-workspace`, `proposal-management`, `task-planning-progress`.
- No shared notification service interface, queue, preference model, webhook/event bus, or M11 contract documentation exists in `apps/api/src/shared/` or `docs/`.
- No notification policy (`FR-M10-17` — Phase 5 notification integration open question, tracked outside canonical `UD-M10-01..16`) approving events or recipient rules has been signed off.

Per Phase 5 Section 9 (**If M11 is unavailable**), no synthetic M11 implementation or stub queue was invented in Module 10.

---

## 2. Candidate Integration Specification (Awaiting M11 & Stakeholder Approval)

### 2.1 Candidate Trigger Events *(Subject to Stakeholder Approval)*

| Candidate Event | Trigger Point in M10 | Current State | Candidate Recipients *(To Confirm)* |
| --- | --- | --- | --- |
| `RESULT_FINALIZED` | Post-commit of `finalizeResult` (`DRAFT -> FINALIZED`) | Implemented transition, no notification emitted | `DEPARTMENT_HEAD` / Publisher role (if needed for approval queue) |
| `RESULT_PUBLISHED` | Post-commit of future `/publish` (`FINALIZED -> PUBLISHED`) | Publication blocked (`UD-M10-07`) | Owning `STUDENT` (`studentUserId`) |
| `RESULT_APPEAL_REVISED` | Post-commit of future M09 revision (`APPEAL_REVISED`) | Blocked (`UD-M10-10` + M09 unavailable) | Owning `STUDENT`, `DEPARTMENT_HEAD` |

### 2.2 Expected Payload Contract (`M10 -> M11`)

```typescript
export interface M10ResultNotificationEvent {
  eventId: string; // Deterministic idempotency key (e.g., `${eventType}:${resultId}:${version}`)
  eventType: "RESULT_FINALIZED" | "RESULT_PUBLISHED" | "RESULT_APPEAL_REVISED";
  resultId: string;
  resultVersion: number;
  version: number;
  recipientUserIds: readonly string[];
  academicCycleId: string;
  occurredAt: string; // ISO-8601 timestamp
}
```

### 2.3 Security, Privacy, Reliability & Idempotency Requirements

1. **No Sensitive Mark Leakage:** Notification payloads must **never** push unpublished (`DRAFT`/`FINALIZED`) numeric component marks over insecure notification channels or expose one student's marks to advisors, peers, or unassigned examiners. Prefer notification prompts directing the authenticated student to `/dashboard/student/results`.
2. **Post-Commit Execution:** Dispatch notifications **strictly after** `prisma.$transaction` commits. A transient M11 failure must **never** roll back or corrupt committed `FinalResult` or `ResultHistory` writes.
3. **Idempotent Delivery:** Include deterministic deduplication keys (`${eventType}:${resultId}:${version}`) so HTTP retries or concurrent duplicate attempts cannot spam recipients.
4. **Recipient Verification:** Resolve `studentUserId` directly from persisted `FinalResult` / M02 `Student`, never from HTTP request input.
5. **Testing Required Once M11 Exists:** Positive dispatch test post-commit, simulated M11 outage test confirming `FinalResult` + `ResultHistory` remain committed without partial state, idempotency retry test, and unauthorized recipient leakage test.
