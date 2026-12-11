"use client";

import { FilterMenu, TableToolbar } from "@/shared/components";
import { useExaminerReviewController } from "../hooks";
import { ExaminerRoundReviewDialog } from "./ExaminerRoundReviewDialog";
import { ExaminerRoundsTable } from "./ExaminerRoundsTable";

const STATUS_FILTER_OPTIONS = [
  { label: "All Rounds", value: "ALL" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Under Review", value: "UNDER_REVIEW" },
  { label: "Title Approved", value: "APPROVED_TITLE_SELECTED" },
  { label: "All Rejected", value: "ALL_REJECTED" },
];

export function ExaminerTitlesWorkspace() {
  const ctrl = useExaminerReviewController();

  return (
    <div className="space-y-4">
      <div className="border border-[#E2E8F0] bg-white p-4">
        <h1 className="text-xl font-semibold text-[#0F172A]">
          Title Examination Queue
        </h1>
        <p className="text-sm text-[#64748B]">
          Review submitted three-title rounds, inspect PDF concept papers, and approve one title or reject all three.
        </p>
      </div>

      <TableToolbar
        search={ctrl.search}
        onSearchChange={ctrl.setSearch}
        searchPlaceholder="Search by group or title..."
        filters={
          <FilterMenu
            value={ctrl.statusFilter}
            onValueChange={ctrl.setStatusFilter}
            options={STATUS_FILTER_OPTIONS}
            ariaLabel="Filter by round status"
          />
        }
      />

      <ExaminerRoundsTable
        rounds={ctrl.roundsQuery.data?.data ?? []}
        pagination={ctrl.roundsQuery.data?.pagination}
        isLoading={ctrl.roundsQuery.isLoading}
        error={ctrl.roundsQuery.error}
        searchQuery={ctrl.debouncedSearch}
        sortBy={ctrl.sortBy}
        sortOrder={ctrl.sortOrder}
        onSort={ctrl.handleSort}
        onPageChange={ctrl.setPage}
        onInspectRound={ctrl.openRoundReview}
      />

      <ExaminerRoundReviewDialog
        open={Boolean(ctrl.activeRoundId)}
        isLoading={ctrl.detailQuery.isLoading}
        error={ctrl.detailQuery.error}
        detail={ctrl.detailQuery.data}
        decisionType={ctrl.decisionType}
        selectedTitleId={ctrl.selectedTitleId}
        feedback={ctrl.feedback}
        titleComments={ctrl.titleComments}
        decisionError={ctrl.decisionError}
        isSubmitting={ctrl.isSubmittingDecision}
        onClose={ctrl.closeRoundReview}
        onDecisionTypeChange={ctrl.setDecisionType}
        onSelectTitle={ctrl.setSelectedTitleId}
        onFeedbackChange={ctrl.setFeedback}
        onTitleCommentChange={ctrl.updateTitleComment}
        onSubmitDecision={() => void ctrl.submitDecision()}
      />
    </div>
  );
}
