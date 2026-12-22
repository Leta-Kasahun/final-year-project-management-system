"use client";

import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebounce } from "@/hooks";
import {
  DataPagination,
  DrawerKeyValueList,
  DrawerSection,
  DrawerSkeleton,
  EmptyState,
  ErrorAlert,
  FilterMenu,
  FilterSelect,
  LoadingButton,
  PageHeader,
  RowActionMenu,
  SearchHighlight,
  SideDrawer,
  TableSkeleton,
  TableToolbar,
} from "@/shared/components";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import { formatDateTime } from "@/shared/utils/date.util";
import {
  APPEAL_COMPONENT_LABELS,
  APPEAL_STATUS_FILTER_OPTIONS,
} from "../constants/appeal.constants";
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
  AppealStatus,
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

      <div className="divide-y divide-[#E2E8F0]">
        {detail.components.map((comp) => {
          const d = compDrafts[comp.id] ?? {
            finding: "",
            recommendation: "REJECTED" as const,
            recommendedMark: "",
            internalNotes: "",
          };
          return (
            <div key={comp.id} className="space-y-2.5 py-4 first:pt-0 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-semibold text-[#0F172A]">
                  {comp.label} (Original: {comp.originalMark ?? "—"} / {comp.maxMark})
                </span>
                {comp.advisorCriteria.length > 0 && (
                  <span className="text-xs text-[#3A5578]">
                    CP1–CP6: {comp.advisorCriteria.join(", ")}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#334155]">{comp.explanation}</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <FilterSelect
                  value={d.recommendation}
                  onValueChange={(value) =>
                    setCompDrafts((prev) => ({
                      ...prev,
                      [comp.id]: {
                        ...d,
                        recommendation: value as AppealComponentDecisionType,
                      },
                    }))
                  }
                  options={[
                    { value: "ACCEPTED", label: "Recommend ACCEPT" },
                    { value: "REJECTED", label: "Recommend REJECT" },
                  ]}
                  ariaLabel={`Recommendation for ${comp.label}`}
                  searchPlaceholder="Filter recommendation..."
                  className="w-full sm:w-full"
                />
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
                  className="rounded-none border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-sm"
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
                className="w-full rounded-none border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-sm"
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
                className="w-full rounded-none border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          );
        })}

        <div className="space-y-2.5 pt-4">
          <label className="block text-xs font-semibold text-[#0F172A]">
            Consolidated Overall Recommendation
          </label>
          <FilterSelect
            value={overallRecommendation}
            onValueChange={(value) =>
              setOverallRecommendation(value as AppealOverallRecommendation)
            }
            options={[
              { value: "APPROVE", label: "APPROVE" },
              { value: "PARTIALLY_APPROVE", label: "PARTIALLY APPROVE" },
              { value: "REJECT", label: "REJECT" },
            ]}
            ariaLabel="Consolidated overall recommendation"
            searchPlaceholder="Filter recommendation..."
            className="w-full sm:w-full"
          />
          <textarea
            rows={3}
            value={overallSummary}
            onChange={(e) => setOverallSummary(e.target.value)}
            placeholder="Internal consolidated summary (min 20 chars, confidential)..."
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={studentVisibleSummary}
            onChange={(e) => setStudentVisibleSummary(e.target.value)}
            placeholder="Optional student-visible summary..."
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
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
      </div>
    </form>
  );
}

export function ExaminerAppealsWorkspace() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AppealStatus | "">("");
  const debouncedSearch = useDebounce(search, 300);

  const query = useAssignedAppeals({
    page,
    limit,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(status ? { status } : {}),
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const detailQuery = useAppealDetail(selectedId);

  const items = query.data?.items ?? [];
  const detail = detailQuery.data;
  const hasActiveFilters = Boolean(search.trim() || status);

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader
        title="Assigned Result Appeals"
        description="Review evidence and submit versioned component-level findings and consolidated recommendations for appeals assigned to your committee."
      />

      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search by reference, student, or ID..."
        filters={
          <FilterMenu
            value={status}
            defaultValue=""
            onValueChange={(val) => {
              setPage(1);
              setStatus(val as AppealStatus | "");
            }}
            options={[
              { value: "", label: "All Statuses" },
              ...APPEAL_STATUS_FILTER_OPTIONS,
            ]}
            label="Status"
            ariaLabel="Filter by appeal status"
            searchPlaceholder="Filter status..."
          />
        }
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
          description={
            hasActiveFilters
              ? "No assigned appeals match your current search or filter."
              : "You will only see result appeals explicitly assigned to your Examiner Committee."
          }
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPage(1);
                  setSearch("");
                  setStatus("");
                }}
                className="rounded-none"
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="border border-[#E2E8F0] bg-white">
          <Table>
            <TableHeader>
              <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
                <TableHead className="font-semibold text-[#0F172A]">Reference</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Student</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Student ID</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Components</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Reviews</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Status</TableHead>
                <TableHead className="w-16 text-right font-semibold text-[#0F172A]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((appeal) => (
                <TableRow key={appeal.id} className="border-[#E2E8F0] hover:bg-[#F0F9FF]">
                  <TableCell className="font-mono text-sm text-[#334155]">
                    <SearchHighlight
                      text={appeal.referenceCode ?? "—"}
                      query={debouncedSearch}
                    />
                  </TableCell>
                  <TableCell className="font-medium text-[#0F172A]">
                    <div className="max-w-[11rem] truncate" title={appeal.studentName}>
                      <SearchHighlight
                        text={appeal.studentName}
                        query={debouncedSearch}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-[#334155]">
                    <div
                      className="max-w-[9rem] truncate"
                      title={appeal.studentUniversityId ?? undefined}
                    >
                      <SearchHighlight
                        text={appeal.studentUniversityId ?? "—"}
                        query={debouncedSearch}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-[#334155]">
                    <div
                      className="max-w-[14rem] truncate"
                      title={appeal.challengedComponents
                        .map((c) => APPEAL_COMPONENT_LABELS[c])
                        .join(", ")}
                    >
                      {appeal.challengedComponents
                        .map((c) => APPEAL_COMPONENT_LABELS[c])
                        .join(", ")}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {appeal.reviewCount} version(s)
                  </TableCell>
                  <TableCell>
                    <AppealStatusBadge status={appeal.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActionMenu
                      ariaLabel={`Actions for ${appeal.referenceCode ?? appeal.studentName}`}
                      items={[
                        {
                          label: "Open Review",
                          icon: <ClipboardCheck className="size-4" />,
                          onClick: () => setSelectedId(appeal.id),
                        },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {query.data ? (
            <DataPagination
              pagination={{
                page: query.data.page,
                limit: query.data.limit,
                total: query.data.total,
                totalPages: query.data.totalPages,
              }}
              label="appeals"
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          ) : null}
        </div>
      )}

      <SideDrawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        size="lg"
        title={detail?.referenceCode ?? "Committee Review"}
        subtitle="Assigned appeal review and version history"
        badge={detail ? <AppealStatusBadge status={detail.status} /> : null}
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedId(null)}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {detailQuery.isPending ? (
          <DrawerSkeleton rows={6} />
        ) : !detail ? (
          <ErrorAlert title="Not found" error="Unable to load appeal." />
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            <DrawerSection title="Appeal Info">
              <DrawerKeyValueList
                items={[
                  { label: "Student", value: detail.studentName },
                  {
                    label: "Student ID",
                    value: detail.studentUniversityId ?? "—",
                    mono: true,
                  },
                  {
                    label: "Submitted",
                    value: formatDateTime(detail.submittedAt),
                  },
                ]}
              />
            </DrawerSection>

            <DrawerSection title="Supporting Evidence">
              <AppealDocumentsSection appealId={detail.id} documents={detail.documents} />
            </DrawerSection>

            {detail.status === "UNDER_REVIEW" && (
              <DrawerSection title="Committee Review">
                <ExaminerReviewForm key={detail.id} detail={detail} />
              </DrawerSection>
            )}

            <DrawerSection title={`Previous Review Versions (${detail.reviews.length})`}>
              {detail.reviews.length === 0 ? (
                <p className="text-sm text-[#64748B]">No review versions submitted yet.</p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {detail.reviews.map((rev) => (
                    <div key={rev.id} className="space-y-1 py-3 first:pt-0 last:pb-0 text-xs">
                      <p className="font-semibold text-[#0F172A]">
                        v{rev.versionNumber} — {rev.overallRecommendation.replaceAll("_", " ")} &middot;{" "}
                        {formatDateTime(rev.submittedAt)}
                      </p>
                      <p className="text-[#334155]">{rev.overallSummary}</p>
                    </div>
                  ))}
                </div>
              )}
            </DrawerSection>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
