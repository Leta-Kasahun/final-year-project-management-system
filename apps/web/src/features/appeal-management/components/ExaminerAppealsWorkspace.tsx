"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  EmptyState,
  ErrorAlert,
  LoadingButton,
  PageHeader,
  TableSkeleton,
  SideDrawer,
} from "@/shared/components";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import { formatDateTime } from "@/shared/utils/date.util";
import { APPEAL_COMPONENT_LABELS } from "../constants/appeal.constants";
import {
  useAppealDetail,
  useAssignedAppeals,
  useInvalidateAppeals,
} from "../hooks/useAppeals";
import { appealService } from "../services/appeal.service";
import type {
  AppealComponentDecisionType,
  AppealDetailDto,
  AppealOverallRecommendation,
} from "../types/appeal.types";
import { AppealDocumentsSection } from "./AppealDocumentsSection";
import { AppealStatusBadge } from "./AppealStatusBadge";

function ExaminerReviewForm({ detail }: { detail: AppealDetailDto }) {
  const invalidate = useInvalidateAppeals();
  const [overallRecommendation, setOverallRecommendation] =
    useState<AppealOverallRecommendation>("PARTIALLY_APPROVE");
  const [overallSummary, setOverallSummary] = useState("");
  const [studentVisibleSummary, setStudentVisibleSummary] = useState("");
  const [busy, setBusy] = useState(false);

  const [compDrafts, setCompDrafts] = useState<
    Record<
      string,
      {
        finding: string;
        recommendation: AppealComponentDecisionType;
        recommendedMark: string;
        internalNotes: string;
      }
    >
  >(() => {
    const init: Record<
      string,
      {
        finding: string;
        recommendation: AppealComponentDecisionType;
        recommendedMark: string;
        internalNotes: string;
      }
    > = {};
    for (const c of detail.components) {
      init[c.id] = {
        finding: "",
        recommendation: "REJECTED",
        recommendedMark: c.originalMark !== null ? String(c.originalMark) : "",
        internalNotes: "",
      };
    }
    return init;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (overallSummary.trim().length < 20) {
      notify.error("Provide an overall summary (minimum 20 characters).");
      return;
    }
    setBusy(true);
    try {
      await appealService.submitReview(detail.id, {
        overallRecommendation,
        overallSummary: overallSummary.trim(),
        ...(studentVisibleSummary.trim()
          ? { studentVisibleSummary: studentVisibleSummary.trim() }
          : {}),
        components: detail.components.map((c) => {
          const d = compDrafts[c.id];
          const markNum = d?.recommendedMark ? Number(d.recommendedMark) : undefined;
          return {
            appealComponentId: c.id,
            finding: d?.finding.trim() ?? "",
            recommendation: d?.recommendation ?? "REJECTED",
            ...(markNum !== undefined && Number.isFinite(markNum)
              ? { recommendedMark: markNum }
              : {}),
            ...(d?.internalNotes.trim() ? { internalNotes: d.internalNotes.trim() } : {}),
          };
        }),
      });
      await invalidate();
      setOverallSummary("");
      setStudentVisibleSummary("");
      notify.success("Committee review version submitted.");
    } catch (err) {
      notify.error(getFriendlyErrorMessage(err, "Unable to submit review."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="border border-border-default bg-bg-main p-3 text-xs text-text-secondary">
        Examiner Committee reviews are versioned and preserved. You cannot directly alter published marks.
      </p>

      {detail.components.map((comp) => {
        const d = compDrafts[comp.id] ?? {
          finding: "",
          recommendation: "REJECTED" as const,
          recommendedMark: "",
          internalNotes: "",
        };
        return (
          <div
            key={comp.id}
            className="space-y-2 border border-border-default bg-bg-surface p-3 text-sm"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <span className="font-semibold text-text-primary">
                {comp.label} (Original: {comp.originalMark ?? "—"} / {comp.maxMark})
              </span>
              {comp.advisorCriteria.length > 0 && (
                <span className="text-xs text-accent">
                  CP1–CP6: {comp.advisorCriteria.join(", ")}
                </span>
              )}
            </div>
            <p className="text-xs text-text-body">{comp.explanation}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={d.recommendation}
                onChange={(e) =>
                  setCompDrafts((prev) => ({
                    ...prev,
                    [comp.id]: {
                      ...d,
                      recommendation: e.target.value as AppealComponentDecisionType,
                    },
                  }))
                }
                className="border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm rounded-none"
              >
                <option value="ACCEPTED">Recommend ACCEPT</option>
                <option value="REJECTED">Recommend REJECT</option>
              </select>
              <input
                type="number"
                step="0.01"
                min={0}
                max={comp.maxMark}
                value={d.recommendedMark}
                onChange={(e) =>
                  setCompDrafts((prev) => ({
                    ...prev,
                    [comp.id]: { ...d, recommendedMark: e.target.value },
                  }))
                }
                placeholder={`Recommended mark (0–${comp.maxMark})`}
                className="border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm rounded-none"
              />
            </div>
            <textarea
              rows={2}
              value={d.finding}
              onChange={(e) =>
                setCompDrafts((prev) => ({
                  ...prev,
                  [comp.id]: { ...d, finding: e.target.value },
                }))
              }
              placeholder="Independent finding for this component (min 10 chars)..."
              className="w-full border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm rounded-none"
            />
            <input
              type="text"
              value={d.internalNotes}
              onChange={(e) =>
                setCompDrafts((prev) => ({
                  ...prev,
                  [comp.id]: { ...d, internalNotes: e.target.value },
                }))
              }
              placeholder="Confidential reviewer note (hidden from student)"
              className="w-full border border-border-default bg-bg-surface px-2.5 py-1.5 text-xs rounded-none"
            />
          </div>
        );
      })}

      <div className="space-y-2 border border-border-default bg-bg-surface p-3">
        <label className="block text-xs font-semibold text-text-primary">
          Consolidated Overall Recommendation
        </label>
        <select
          value={overallRecommendation}
          onChange={(e) =>
            setOverallRecommendation(e.target.value as AppealOverallRecommendation)
          }
          className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm rounded-none"
        >
          <option value="APPROVE">APPROVE</option>
          <option value="PARTIALLY_APPROVE">PARTIALLY APPROVE</option>
          <option value="REJECT">REJECT</option>
        </select>
        <textarea
          rows={3}
          value={overallSummary}
          onChange={(e) => setOverallSummary(e.target.value)}
          placeholder="Internal consolidated summary (min 20 chars, confidential)..."
          className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm rounded-none"
        />
        <textarea
          rows={2}
          value={studentVisibleSummary}
          onChange={(e) => setStudentVisibleSummary(e.target.value)}
          placeholder="Optional student-visible summary..."
          className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm rounded-none"
        />
        <LoadingButton
          type="submit"
          isLoading={busy}
          loadingText="Submitting Review..."
          className="rounded-none bg-brand-primary text-white hover:bg-brand-hover"
        >
          Submit Review Version {(detail.reviews[0]?.versionNumber ?? 0) + 1}
        </LoadingButton>
      </div>
    </form>
  );
}

export function ExaminerAppealsWorkspace() {
  const query = useAssignedAppeals({ page: 1, limit: 20 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const detailQuery = useAppealDetail(selectedId);

  const items = query.data?.items ?? [];
  const detail = detailQuery.data;

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        title="Assigned Result Appeals"
        description="Review evidence and submit versioned component-level findings and consolidated recommendations for appeals assigned to your committee."
      />

      {query.isPending ? (
        <TableSkeleton />
      ) : query.isError ? (
        <ErrorAlert
          title="Unable to load assigned appeals"
          error={getFriendlyErrorMessage(query.error)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No assigned appeals"
          description="You will only see result appeals explicitly assigned to your Examiner Committee."
        />
      ) : (
        <div className="border border-border-default bg-bg-surface">
          <Table>
            <TableHeader>
              <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
                <TableHead className="font-semibold text-[#0F172A]">Reference</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Student</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Components</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Reviews</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Status</TableHead>
                <TableHead className="text-right font-semibold text-[#0F172A]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((appeal) => (
                <TableRow key={appeal.id} className="hover:bg-[#F0F9FF]">
                  <TableCell className="font-medium text-text-primary">
                    {appeal.referenceCode ?? "—"}
                  </TableCell>
                  <TableCell>
                    {appeal.studentName} ({appeal.studentUniversityId ?? "—"})
                  </TableCell>
                  <TableCell className="text-xs text-text-body">
                    {appeal.challengedComponents
                      .map((c) => APPEAL_COMPONENT_LABELS[c])
                      .join(", ")}
                  </TableCell>
                  <TableCell className="text-xs text-text-secondary">
                    {appeal.reviewCount} version(s)
                  </TableCell>
                  <TableCell>
                    <AppealStatusBadge status={appeal.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      onClick={() => setSelectedId(appeal.id)}
                    >
                      Open Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <SideDrawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail?.referenceCode ?? "Committee Review"}
        subtitle="Assigned appeal review and version history"
      >
        {detailQuery.isPending ? (
          <TableSkeleton />
        ) : !detail ? (
          <ErrorAlert title="Not found" error="Unable to load appeal." />
        ) : (
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">Supporting Evidence</h3>
              <AppealDocumentsSection appealId={detail.id} documents={detail.documents} />
            </div>

            {detail.status === "UNDER_REVIEW" && <ExaminerReviewForm key={detail.id} detail={detail} />}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">
                Previous Review Versions ({detail.reviews.length})
              </h3>
              {detail.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="space-y-1 border border-border-default bg-bg-main p-3 text-xs"
                >
                  <p className="font-semibold text-text-primary">
                    v{rev.versionNumber} — {rev.overallRecommendation.replaceAll("_", " ")} &middot;{" "}
                    {formatDateTime(rev.submittedAt)}
                  </p>
                  <p className="text-text-body">{rev.overallSummary}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
