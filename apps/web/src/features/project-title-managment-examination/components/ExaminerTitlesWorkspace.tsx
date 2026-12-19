"use client";

import { USER_ROLES } from "@/constants";
import {
  ComingSoonCard,
  DashboardSkeleton,
  FilterMenu,
  TableToolbar,
} from "@/shared/components";
import { useAuthStore } from "@/stores";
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
  const currentUser = useAuthStore((s) => s.user);
  const ctrl = useExaminerReviewController();

  if (!currentUser) {
    return <DashboardSkeleton />;
  }

  if (currentUser.role !== USER_ROLES.EXAMINER_COMMITTEE) {
    return (
      <ComingSoonCard
        title="Access Restricted"
        description="Title examination is only available to Examiner Committee members."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-h1">Title Examination</h1>
        <p className="text-body">
          Review submitted three-title rounds, inspect concept paper PDFs, and
          record committee decisions.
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
            label="Status"
            ariaLabel="Filter by round status"
            searchPlaceholder="Filter status..."
          />
        }
      />

      <ExaminerRoundsTable
        rounds={ctrl.roundsQuery.data?.data ?? []}
        pagination={ctrl.roundsQuery.data?.pagination}
        isLoading={ctrl.roundsQuery.isLoading}
        error={ctrl.roundsQuery.error}
        searchQuery={ctrl.debouncedSearch}
        hasActiveFilters={ctrl.hasActiveFilters}
        sortBy={ctrl.sortBy}
        sortOrder={ctrl.sortOrder}
        onSort={ctrl.handleSort}
        onPageChange={ctrl.setPage}
        onResetFilters={ctrl.resetFilters}
        onInspectRound={ctrl.openRoundReview}
      />

      <ExaminerRoundReviewDialog
        key={ctrl.activeRoundId ?? "closed"}
        open={Boolean(ctrl.activeRoundId)}
        isLoading={ctrl.detailQuery.isLoading}
        error={ctrl.detailQuery.error}
        detail={ctrl.detailQuery.data}
        decisionType={ctrl.decisionType}
        selectedTitleId={ctrl.selectedTitleId}
        feedback={ctrl.feedback}
        titleComments={ctrl.titleComments}
        decisionError={ctrl.decisionError}
        submissionError={ctrl.submissionError}
        isSubmitting={ctrl.isSubmittingDecision}
        onClose={ctrl.closeRoundReview}
        onDecisionTypeChange={ctrl.setDecisionType}
        onSelectTitle={ctrl.setSelectedTitleId}
        onFeedbackChange={ctrl.setFeedback}
        onTitleCommentChange={ctrl.updateTitleComment}
        onClearDecisionError={ctrl.clearDecisionError}
        onSubmitDecision={() => void ctrl.submitDecision()}
      />
    </div>
  );
}
