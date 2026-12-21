import { describe, expect, test } from "vitest";
import { USER_ROLES } from "@/constants";
import {
  formatActorInitials,
  formatAuditAction,
  formatEntityTypeLabel,
  getAuditActionTone,
  parseUserAgentSummary,
} from "../utils/audit-format";

describe("Audit log formatting helpers", () => {
  test("formats action enums into human-readable labels", () => {
    expect(formatAuditAction("LOGIN_FAILED")).toBe("Failed Login Attempt");
    expect(formatAuditAction("PROPOSAL_REVISION_REQUESTED")).toBe(
      "Proposal Revision Requested",
    );
  });

  test("maps severity tones cleanly", () => {
    expect(getAuditActionTone("LOGIN_FAILED")).toBe("danger");
    expect(getAuditActionTone("PROPOSAL_APPROVED")).toBe("info");
    expect(getAuditActionTone("TASK_UPDATED")).toBe("neutral");
  });

  test("formats entity labels, actor initials, and user agents", () => {
    expect(formatEntityTypeLabel("TitleSubmissionRound")).toBe("Title Round");
    expect(
      formatActorInitials({
        id: "1",
        firstName: "Leta",
        lastName: "Kasahun",
        username: "admin",
        role: USER_ROLES.SUPER_ADMIN,
      }),
    ).toBe("LK");
    expect(formatActorInitials(null)).toBe("SY");
    expect(
      parseUserAgentSummary(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe("Chrome · Windows");
  });
});
