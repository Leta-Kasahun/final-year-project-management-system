"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterMenu, FilterSelect, TableToolbar } from "@/shared/components";
import { useAuthStore } from "@/stores";
import { useDefenseController } from "../hooks";
import { CreateDefenseDialog } from "./CreateDefenseDialog";
import { DefenseGradingDialog } from "./DefenseGradingDialog";
import { DefensesTable } from "./DefensesTable";

const STATUS_FILTER_OPTIONS = [
  { label: "All Defenses", value: "ALL" },
  { label: "Scheduled", value: "SCHEDULED" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Cancelled", value: "CANCELLED" },
];

interface DefenseWorkspaceProps {
  mode: "examiner" | "monitoring";
}

export function DefenseWorkspace({ mode }: DefenseWorkspaceProps) {
  const ctrl = useDefenseController();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const canGrade = mode === "examiner";
  const examiners = ctrl.examinersQuery.data ?? [];
  const cycles = ctrl.cyclesQuery.data ?? [];

  const examinerOptions = [
    { label: "All Examiners", value: "ALL" },
    ...examiners.map((ex) => ({
      label: `${ex.firstName} ${ex.lastName}`,
      value: ex.id,
    })),
  ];

  const cycleOptions = [
    { label: "All Cycles", value: "ALL" },
    ...cycles.map((c) => ({
      label: c.name,
      value: c.id,
    })),
  ];

  const showingMine =
    Boolean(currentUserId) && ctrl.examinerFilter === currentUserId;

  const hasActiveFilters = Boolean(
    ctrl.search ||
      ctrl.statusFilter !== "ALL" ||
      ctrl.examinerFilter !== "ALL" ||
      ctrl.cycleFilter !== "ALL",
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 border border-border-default bg-bg-surface p-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-h2">
            {canGrade
              ? "Final Defense & Examiner Grading"
              : "Final Defense Monitoring"}
          </h1>
          <p className="text-small">
            {canGrade
              ? "Inspect approved project deliverables, conduct final defenses, and record 30/30/20 examiner marks."
              : "Schedule final defense sessions and monitor Examiner Committee grading progress across groups."}
          </p>
        </div>

        <Button
          type="button"
          onClick={() => ctrl.setCreateDialogOpen(true)}
          className="h-10 shrink-0 cursor-pointer rounded-none bg-brand-primary px-4 text-white hover:bg-brand-hover"
        >
          <Plus className="size-4" />
          <span>New Defense Record</span>
        </Button>
      </div>

      <TableToolbar
        search={ctrl.search}
        onSearchChange={ctrl.setSearch}
        searchPlaceholder="Search by group, title, or venue..."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <FilterMenu
              value={ctrl.statusFilter}
              onValueChange={ctrl.setStatusFilter}
              options={STATUS_FILTER_OPTIONS}
              ariaLabel="Filter by defense status"
            />
            {cycles.length > 0 ? (
              <FilterSelect
                value={ctrl.cycleFilter}
                onValueChange={ctrl.setCycleFilter}
                options={cycleOptions}
                placeholder="All Cycles"
                searchPlaceholder="Search cycles..."
                ariaLabel="Filter by academic cycle"
                className="sm:w-44"
              />
            ) : null}
            <FilterSelect
              value={ctrl.examinerFilter}
              onValueChange={ctrl.setExaminerFilter}
              options={examinerOptions}
              placeholder="All Examiners"
              searchPlaceholder="Search examiners..."
              ariaLabel="Filter by assigned examiner"
              className="sm:w-48"
            />
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            {canGrade && currentUserId ? (
              <Button
                type="button"
                variant={showingMine ? "default" : "outline"}
                onClick={() =>
                  ctrl.setExaminerFilter(showingMine ? "ALL" : currentUserId)
                }
                className={
                  showingMine
                    ? "cursor-pointer rounded-none bg-brand-primary text-white hover:bg-brand-hover"
                    : "cursor-pointer rounded-none"
                }
              >
                My Defenses
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              disabled={!hasActiveFilters}
              onClick={ctrl.clearFilters}
              className="rounded-none"
            >
              Clear filters
            </Button>
          </div>
        }
      />

      <DefensesTable
        defenses={ctrl.defensesQuery.data?.data ?? []}
        pagination={ctrl.defensesQuery.data?.pagination}
        isLoading={ctrl.defensesQuery.isLoading}
        error={ctrl.defensesQuery.error}
        searchQuery={ctrl.debouncedSearch}
        hasActiveFilters={hasActiveFilters}
        sortBy={ctrl.sortBy}
        sortOrder={ctrl.sortOrder}
        canGrade={canGrade}
        onSort={ctrl.handleSort}
        onPageChange={ctrl.setPage}
        onLimitChange={ctrl.setLimit}
        onClearFilters={ctrl.clearFilters}
        onCreateNew={() => ctrl.setCreateDialogOpen(true)}
        onOpenDefense={ctrl.openDefenseDetail}
      />

      <CreateDefenseDialog
        open={ctrl.createDialogOpen}
        groups={ctrl.eligibleGroupsQuery.data?.data ?? []}
        examiners={examiners}
        groupSearch={ctrl.eligibleGroupSearch}
        onGroupSearchChange={ctrl.setEligibleGroupSearch}
        isLoadingGroups={ctrl.eligibleGroupsQuery.isLoading}
        isSubmitting={ctrl.isCreating}
        onClose={() => ctrl.setCreateDialogOpen(false)}
        onCreate={ctrl.createDefense}
      />

      <DefenseGradingDialog
        open={Boolean(ctrl.activeDefenseId)}
        isLoading={ctrl.detailQuery.isLoading}
        error={ctrl.detailQuery.error}
        defense={ctrl.detailQuery.data}
        examiners={examiners}
        gradeRows={ctrl.gradeRows}
        hasUnsavedChanges={ctrl.hasUnsavedChanges}
        gradingError={ctrl.gradingError}
        canGrade={canGrade}
        isUpdating={ctrl.isUpdating}
        isSavingDraft={ctrl.isSavingDraft}
        isSubmittingGrades={ctrl.isSubmittingGrades}
        onClose={ctrl.closeDefenseDetail}
        onUpdateDefense={ctrl.updateDefense}
        onUpdateRow={ctrl.updateGradeRow}
        onApplyGroupMarks={ctrl.applyGroupMarksToAllDrafts}
        onSaveDraft={() => void ctrl.saveDraftGrades()}
        onSubmitGrades={() => void ctrl.submitFinalGrades()}
      />
    </div>
  );
}
