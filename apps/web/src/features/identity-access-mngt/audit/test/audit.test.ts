import { describe, expect, test } from "vitest";
import { USER_ROLES } from "@/constants";
import type { AuditLogItem } from "../types/audit.types";
import {
  buildAuditHeadline,
  extractDeviceBrowserOs,
  extractMetadataBreakdown,
  formatActorInitials,
  formatAuditAction,
  formatAuditTargetSummary,
  formatEntityTypeLabel,
  formatIpAddress,
  formatReadableUserAgent,
  getAuditActionCategory,
  getAuditActionTone,
  humanizeAuditKey,
  parseUserAgentSummary,
} from "../utils/audit-format";

const SAMPLE_ACTOR = {
  id: "1",
  firstName: "Leta",
  lastName: "Kasahun",
  username: "admin",
  role: USER_ROLES.SUPER_ADMIN,
};

function makeLog(overrides: Partial<AuditLogItem> = {}): AuditLogItem {
  return {
    id: "log-1",
    actorId: "1",
    actor: SAMPLE_ACTOR,
    action: "PROPOSAL_APPROVED",
    entityType: "Proposal",
    entityId: "prop-1",
    metadata: null,
    ipAddress: "127.0.0.1",
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36",
    createdAt: "2026-12-21T10:00:00.000Z",
    ...overrides,
  };
}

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
    expect(formatActorInitials(SAMPLE_ACTOR)).toBe("LK");
    expect(formatActorInitials(null)).toBe("SY");
    expect(
      parseUserAgentSummary(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe("Chrome 131 · Windows");
    expect(
      formatReadableUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe("Chrome 131 on Windows · Desktop");
    expect(getAuditActionCategory("LOGIN_FAILED")).toBe("SECURITY");
    expect(getAuditActionCategory("PROPOSAL_APPROVED")).toBe("WORKFLOW");
  });

  test("humanizes technical keys and builds headlines cleanly", () => {
    expect(humanizeAuditKey("createdAt")).toBe("Created At");
    expect(humanizeAuditKey("review.required_corrections")).toBe(
      "Review / Required Corrections",
    );
    expect(buildAuditHeadline(makeLog({ action: "LOGIN_SUCCESS" }))).toBe(
      "Leta Kasahun signed in",
    );
    expect(buildAuditHeadline(makeLog())).toBe(
      "Leta Kasahun · Proposal Approved · Proposal",
    );
  });

  test("extracts device, browser, OS, and metadata breakdown", () => {
    expect(
      extractDeviceBrowserOs(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1",
      ),
    ).toEqual({
      device: "Mobile",
      browser: "Safari",
      os: "iOS",
    });

    expect(
      extractMetadataBreakdown({
        before: { status: "PENDING", score: 70 },
        after: { status: "APPROVED", score: 70 },
      }),
    ).toEqual({
      kind: "diff",
      rows: [{ field: "Status", before: "PENDING", after: "APPROVED" }],
      unchangedCount: 1,
    });

    expect(
      extractMetadataBreakdown({
        proposalId: "550e8400-e29b-41d4-a716-446655440000",
        studentId: "UGR/1007/14",
        groupCode: "SE-G1",
        approved: true,
      }),
    ).toEqual({
      kind: "attributes",
      rows: [
        { field: "Student Id", after: "UGR/1007/14" },
        { field: "Group Code", after: "SE-G1" },
        { field: "Approved", after: "Yes" },
      ],
    });

    expect(formatIpAddress("::1")).toBe("Localhost (127.0.0.1)");
    expect(formatIpAddress("::ffff:192.168.1.25")).toBe("192.168.1.25");
    expect(formatIpAddress(null)).toBe("—");

    expect(
      formatAuditTargetSummary(
        makeLog({
          entityId: "550e8400-e29b-41d4-a716-446655440000",
          metadata: { title: "Smart Campus Attendance" },
        }),
      ),
    ).toBe("Smart Campus Attendance");

    expect(
      formatAuditTargetSummary(
        makeLog({
          entityId: "cm4xyz1234567890abcdef",
          metadata: null,
        }),
      ),
    ).toBe("Proposal record");

    expect(
      formatAuditTargetSummary(
        makeLog({
          action: "LOGIN_SUCCESS",
          entityType: "RefreshToken",
          entityId: "cm4xyz1234567890abcdef",
          metadata: null,
        }),
      ),
    ).toBe("@admin");
  });
});
