"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DrawerKeyValueList,
  DrawerSection,
  ErrorAlert,
  FilterSelect,
  LoadingButton,
} from "@/shared/components";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import { formatDateTime } from "@/shared/utils/date.util";
import { useInvalidateAppeals } from "../hooks/useAppeals";
import { appealService } from "../services/appeal.service";
import type {
  AppealComponentDecisionType,
  AppealDetailDto,
  AppealUserOption,
} from "../types/appeal.types";
import { AppealDocumentsSection } from "./AppealDocumentsSection";
import { AppealHistoryTimeline } from "./AppealHistoryTimeline";
import { AppealCorrectionBadge } from "./AppealStatusBadge";

interface CompDecisionDraft {
  decision: AppealComponentDecisionType;
  reason: string;
  revisedMark: string;
}

export function DepartmentHeadAppealDetail({
  detail,
  committees,
  reviewers,
}: {
  detail: AppealDetailDto;
  committees: AppealUserOption[];
  reviewers: AppealUserOption[];
}) {
  const invalidate = useInvalidateAppeals();
  const [busy, setBusy] = useState(false);

  const [committeeId, setCommitteeId] = useState(detail.assignedCommitteeId ?? "");
  const [infoMessage, setInfoMessage] = useState("");
  const [rereviewReason, setRereviewReason] = useState("");
  const [reviewerId, setReviewerId] = useState(detail.independentReviewerId ?? "");
  const [reviewerReason, setReviewerReason] = useState("");
  const [internalNotes, setInternalNotes] = useState(detail.departmentHeadInternalNotes ?? "");
  const [finalExplanation, setFinalExplanation] = useState(detail.finalDecisionExplanation ?? "");
  const [closeReason, setCloseReason] = useState("");
  const [reopenReason, setReopenReason] = useState("");

  const [drafts, setDrafts] = useState<Record<string, CompDecisionDraft>>(() => {
    const init: Record<string, CompDecisionDraft> = {};
    for (const c of detail.components) {
      init[c.id] = {
        decision: c.decision ?? "REJECTED",
        reason: c.decisionReason ?? "",
        revisedMark:
          c.revisedMark !== null
            ? String(c.revisedMark)
            : c.originalMark !== null
              ? String(c.originalMark)
              : "",
      };
    }
    return init;
  });

  const runAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    setBusy(true);
    try {
      await fn();
      await invalidate();
      notify.success(successMsg);
    } catch (err) {
      notify.error(getFriendlyErrorMessage(err, "Action failed."));
    } finally {
      setBusy(false);
    }
  };

  const isClosed = detail.status === "CLOSED";
  const isCompleted =
    detail.status === "APPROVED" ||
    detail.status === "PARTIALLY_APPROVED" ||
    detail.status === "REJECTED";
  const hasAdvisorDispute = detail.challengedComponents.includes("ADVISOR_EVALUATION");

  const eligibleReviewers = reviewers.filter(
    (r) => r.id !== detail.originalAdvisorUserId,
  );

  return (
    <div className="divide-y divide-[#E2E8F0]">
      <DrawerSection title="Appeal Summary">
        <DrawerKeyValueList
          items={[
            {
              label: "Student",
              value: `${detail.studentName} (${detail.studentUniversityId ?? "—"})`,
            },
            {
              label: "Original Total",
              value: (
                <span className="font-semibold tabular-nums">
                  {detail.originalResultSnapshot?.totalMark ?? "—"} / 100
                </span>
              ),
            },
            {
              label: "Current Total (M10)",
              value: (
                <span className="font-semibold tabular-nums">
                  {detail.currentResultSnapshot?.totalMark ?? "—"} / 100 (v
                  {detail.currentResultSnapshot?.resultVersion ?? "—"})
                </span>
              ),
            },
            {
              label: "Assigned Committee",
              value: detail.assignedCommitteeName ?? "Unassigned",
            },
            {
              label: "M10 Correction",
              value: <AppealCorrectionBadge status={detail.correctionStatus} />,
            },
            ...(detail.correctionStatus === "COMPLETED"
              ? [
                  {
                    label: "Correction Ref",
                    value: `Version ${detail.correctionResultVersion} · ${detail.correctionReferenceId ?? "—"}`,
                    mono: true,
                  },
                ]
              : []),
            ...(detail.reopenCount > 0
              ? [{ label: "Reopened", value: `${detail.reopenCount}x` }]
              : []),
          ]}
        />

        {detail.correctionStatus === "FAILED" && (
          <div className="space-y-2 border border-[#DC2626] bg-[#FEF2F2] p-3">
            <ErrorAlert
              title="Module 10 Result Correction Failed"
              error={detail.correctionError ?? "Correction failed to execute."}
            />
            <LoadingButton
              isLoading={busy}
              size="sm"
              className="rounded-none bg-[#DC2626] text-white hover:bg-[#B91C1C]"
              onClick={() =>
                void runAction(
                  () => appealService.retryCorrection(detail.id),
                  "Module 10 correction executed.",
                )
              }
            >
              Retry Module 10 Correction
            </LoadingButton>
          </div>
        )}
      </DrawerSection>

      {!isClosed && (
        <DrawerSection title="Committee Assignment & Information Requests">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="w-full sm:min-w-[200px] sm:flex-1">
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Assign Examiner Committee
              </label>
              <FilterSelect
                value={committeeId}
                onValueChange={setCommitteeId}
                options={[
                  { value: "", label: "Select committee member..." },
                  ...committees.map((c) => ({ value: c.id, label: c.fullName })),
                ]}
                placeholder="Select committee member..."
                searchPlaceholder="Search committee members..."
                ariaLabel="Assign Examiner Committee"
                className="w-full sm:w-full"
              />
            </div>
            <LoadingButton
              isLoading={busy}
              disabled={!committeeId}
              className="rounded-none bg-accent text-white"
              onClick={() =>
                void runAction(
                  () => appealService.assignCommittee(detail.id, committeeId),
                  "Appeal assigned to Examiner Committee.",
                )
              }
            >
              Assign Committee
            </LoadingButton>
          </div>

          <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="w-full sm:min-w-[200px] sm:flex-1">
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Request Additional Information from Student
              </label>
              <input
                type="text"
                value={infoMessage}
                onChange={(e) => setInfoMessage(e.target.value)}
                placeholder="Specify documents or clarification needed..."
                className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm rounded-none"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={busy || infoMessage.trim().length < 10}
              className="rounded-none"
              onClick={() =>
                void runAction(
                  async () => {
                    await appealService.requestInfo(detail.id, infoMessage.trim());
                    setInfoMessage("");
                  },
                  "Additional information requested.",
                )
              }
            >
              Request Info
            </Button>
          </div>

          {detail.assignedCommitteeId && (
            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="w-full sm:min-w-[200px] sm:flex-1">
                <label className="mb-1 block text-xs font-medium text-text-secondary">
                  Request Another Review Version from Assigned Committee
                </label>
                <input
                  type="text"
                  value={rereviewReason}
                  onChange={(e) => setRereviewReason(e.target.value)}
                  placeholder="Reason (incomplete, unclear, contradictory findings)..."
                  className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm rounded-none"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={busy || rereviewReason.trim().length < 10}
                className="rounded-none"
                onClick={() =>
                  void runAction(
                    async () => {
                      await appealService.requestRereview(detail.id, rereviewReason.trim());
                      setRereviewReason("");
                    },
                    "Re-review requested from committee.",
                  )
                }
              >
                Request Re-review
              </Button>
            </div>
          )}

          {hasAdvisorDispute && (
            <div className="space-y-2 border-t border-border-default pt-3">
              <p className="text-xs font-semibold text-accent">
                Advisor Evaluation Dispute — Conflict-of-Interest Safeguard
              </p>
              <p className="text-xs text-text-secondary">
                Original advisor ({detail.originalAdvisorName ?? "Unknown"}) cannot approve their own evaluation. Optionally assign an independent reviewer.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
                <div className="w-full sm:min-w-[180px] sm:flex-1">
                  <FilterSelect
                    value={reviewerId}
                    onValueChange={setReviewerId}
                    options={[
                      { value: "", label: "Select independent reviewer..." },
                      ...eligibleReviewers.map((r) => ({
                        value: r.id,
                        label: `${r.fullName} (${r.role.replaceAll("_", " ")})`,
                      })),
                    ]}
                    placeholder="Select independent reviewer..."
                    searchPlaceholder="Search reviewers..."
                    ariaLabel="Select independent reviewer"
                    className="w-full sm:w-full"
                  />
                </div>
                <input
                  type="text"
                  value={reviewerReason}
                  onChange={(e) => setReviewerReason(e.target.value)}
                  placeholder="Reason (min 10 chars)"
                  className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm rounded-none sm:min-w-[160px] sm:flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy || !reviewerId || reviewerReason.trim().length < 10}
                  className="rounded-none"
                  onClick={() =>
                    void runAction(
                      () =>
                        appealService.assignIndependentReviewer(
                          detail.id,
                          reviewerId,
                          reviewerReason.trim(),
                        ),
                      "Independent reviewer assigned.",
                    )
                  }
                >
                  Assign Reviewer
                </Button>
              </div>
            </div>
          )}
        </DrawerSection>
      )}

      <DrawerSection title="Challenged Components & Independent Decisions">
        <div className="divide-y divide-[#E2E8F0]">
          {detail.components.map((comp) => {
            const draft = drafts[comp.id] ?? {
              decision: "REJECTED" as const,
              reason: "",
              revisedMark: "",
            };
            return (
              <div
                key={comp.id}
                className="space-y-3 py-4 first:pt-0 last:pb-0 text-sm"
              >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-text-primary">
                  {comp.label} — Original: {comp.originalMark ?? "—"} / {comp.maxMark}
                </span>
                {comp.advisorCriteria.length > 0 && (
                  <span className="text-xs text-accent">
                    Criteria: {comp.advisorCriteria.join(", ")}
                  </span>
                )}
              </div>
              <p className="text-text-body">{comp.explanation}</p>
              {comp.advisorClarification && (
                <div className="border-t border-[#E2E8F0] pt-2 text-xs">
                  <p className="font-semibold text-[#0F172A]">
                    Advisor Clarification ({comp.advisorClarificationByName}):
                  </p>
                  <p className="mt-0.5 text-[#334155]">{comp.advisorClarification}</p>
                </div>
              )}

              {!isClosed && (
                <div className="grid grid-cols-1 gap-2 border-t border-border-default pt-3 sm:grid-cols-3">
                  <FilterSelect
                    value={draft.decision}
                    onValueChange={(value) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [comp.id]: {
                          ...draft,
                          decision: value as AppealComponentDecisionType,
                        },
                      }))
                    }
                    options={[
                      { value: "ACCEPTED", label: "ACCEPT" },
                      { value: "REJECTED", label: "REJECT" },
                    ]}
                    ariaLabel={`Decision for ${comp.label}`}
                    searchPlaceholder="Filter decision..."
                    className="w-full sm:w-full"
                  />
                  {draft.decision === "ACCEPTED" && (
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      max={comp.maxMark}
                      value={draft.revisedMark}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [comp.id]: { ...draft, revisedMark: e.target.value },
                        }))
                      }
                      placeholder={`Revised (0–${comp.maxMark})`}
                      className="border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm rounded-none"
                    />
                  )}
                  <input
                    type="text"
                    value={draft.reason}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [comp.id]: { ...draft, reason: e.target.value },
                      }))
                    }
                    placeholder="Mandatory decision reason (min 10 chars)"
                    className="border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm sm:col-span-3 rounded-none"
                  />
                </div>
              )}
            </div>
            );
          })}
        </div>

        {!isClosed && (
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <LoadingButton
              isLoading={busy}
              className="rounded-none bg-accent text-white"
              onClick={() =>
                void runAction(async () => {
                  const decisions = detail.components.map((c) => {
                    const d = drafts[c.id];
                    const parsedMark = d?.revisedMark ? Number(d.revisedMark) : undefined;
                    return {
                      appealComponentId: c.id,
                      decision: d?.decision ?? "REJECTED",
                      reason: d?.reason.trim() ?? "",
                      ...(d?.decision === "ACCEPTED" &&
                      parsedMark !== undefined &&
                      Number.isFinite(parsedMark)
                        ? { revisedMark: parsedMark }
                        : {}),
                    };
                  });
                  await appealService.recordComponentDecisions(detail.id, decisions);
                }, "Component decisions recorded.")
              }
            >
              Save Component Decisions
            </LoadingButton>
          </div>
        )}
      </DrawerSection>

      {!isClosed && (
        <DrawerSection title="Finalize Appeal Decision (Authorizes Module 10 Correction)">
          <textarea
            rows={3}
            value={finalExplanation}
            onChange={(e) => setFinalExplanation(e.target.value)}
            placeholder="Student-visible final decision explanation (min 20 characters)..."
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
          />
          <LoadingButton
            isLoading={busy}
            disabled={finalExplanation.trim().length < 20}
            className="rounded-none bg-brand-primary text-white hover:bg-brand-hover"
            onClick={() =>
              void runAction(
                () =>
                  appealService.finalizeDecision(detail.id, finalExplanation.trim()),
                "Final decision recorded.",
              )
            }
          >
            Record Final Decision
          </LoadingButton>
        </DrawerSection>
      )}

      <DrawerSection title="Confidential Department Head Notes (Hidden from Student)">
        <textarea
          rows={2}
          value={internalNotes}
          onChange={(e) => setInternalNotes(e.target.value)}
          className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          className="rounded-none"
          onClick={() =>
            void runAction(
              () => appealService.saveInternalNotes(detail.id, internalNotes),
              "Internal notes saved.",
            )
          }
        >
          Save Notes
        </Button>
      </DrawerSection>

      <DrawerSection
        title={`Examiner Committee Review History (${detail.reviews.length} version(s))`}
      >
        {detail.reviews.length === 0 ? (
          <p className="text-sm text-[#64748B]">No committee reviews submitted yet.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {detail.reviews.map((rev) => (
              <div key={rev.id} className="space-y-2 py-3 first:pt-0 last:pb-0 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold text-[#0F172A]">
                    Version {rev.versionNumber} — {rev.overallRecommendation.replaceAll("_", " ")}
                  </span>
                  <span className="text-xs text-[#64748B]">
                    {rev.reviewerName} &middot; {formatDateTime(rev.submittedAt)}
                  </span>
                </div>
                {rev.overallSummary && (
                  <p className="text-xs text-[#334155]">{rev.overallSummary}</p>
                )}
                <ul className="space-y-1 pt-1 text-xs text-[#334155]">
                  {rev.components.map((rc) => (
                    <li key={rc.id}>
                      <strong>{rc.componentType}:</strong> {rc.recommendation}
                      {rc.recommendedMark !== null ? ` (${rc.recommendedMark})` : ""} — {rc.finding}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </DrawerSection>

      <DrawerSection title="Supporting Documents">
        <AppealDocumentsSection appealId={detail.id} documents={detail.documents} />
      </DrawerSection>

      {isCompleted && (
        <DrawerSection title="Closure">
          <div className="flex flex-wrap items-end gap-2">
            <input
              type="text"
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
              placeholder="Optional closure note..."
              className="min-w-[200px] flex-1 rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
            />
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              className="rounded-none"
              onClick={() =>
                void runAction(
                  () => appealService.closeAppeal(detail.id, closeReason),
                  "Appeal manually closed.",
                )
              }
            >
              Manually Close Appeal
            </Button>
          </div>
        </DrawerSection>
      )}

      {isClosed && (
        <DrawerSection title="Closed Appeal">
          <p className="text-xs font-medium text-[#0F172A]">
            Closed {detail.closedAt ? formatDateTime(detail.closedAt) : ""} —{" "}
            {detail.closureReason}
          </p>
          <input
            type="text"
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="Mandatory reason for serious administrative mistake (min 20 chars)..."
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
          />
          <Button
            type="button"
            disabled={busy || reopenReason.trim().length < 20}
            className="rounded-none bg-[#3A5578] text-white hover:bg-[#304B6D]"
            onClick={() =>
              void runAction(
                async () => {
                  await appealService.reopenAppeal(detail.id, reopenReason.trim());
                  setReopenReason("");
                },
                "Appeal reopened for review.",
              )
            }
          >
            Reopen Closed Appeal
          </Button>
        </DrawerSection>
      )}

      <DrawerSection title="Full Audit Timeline">
        <AppealHistoryTimeline history={detail.history} />
      </DrawerSection>
    </div>
  );
}
