"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterMenu, TableToolbar } from "@/shared/components";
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
  const canGrade = mode === "examiner";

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
              ? "Inspect approved project deliverables, conduct final defenses, and record 30/30/20/20 examiner marks."
              : "Schedule final defense sessions and monitor Examiner Committee grading progress across groups."}
          </p>
        </div>

        <Button
          type="button"
          onClick={() => ctrl.setCreateDialogOpen(true)}
          className="h-10 shrink-0 rounded-none bg-brand-primary px-4 text-white hover:bg-brand-hover cursor-pointer"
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
          <FilterMenu
            value={ctrl.statusFilter}
            onValueChange={ctrl.setStatusFilter}
            options={STATUS_FILTER_OPTIONS}
            ariaLabel="Filter by defense status"
          />
        }
      />

      <DefensesTable
        defenses={ctrl.defensesQuery.data?.data ?? []}
        pagination={ctrl.defensesQuery.data?.pagination}
        isLoading={ctrl.defensesQuery.isLoading}
        error={ctrl.defensesQuery.error}
        searchQuery={ctrl.debouncedSearch}
        sortBy={ctrl.sortBy}
        sortOrder={ctrl.sortOrder}
        canGrade={canGrade}
        onSort={ctrl.handleSort}
        onPageChange={ctrl.setPage}
        onOpenDefense={ctrl.openDefenseDetail}
      />

      <CreateDefenseDialog
        open={ctrl.createDialogOpen}
        groups={ctrl.eligibleGroupsQuery.data?.data ?? []}
        examiners={ctrl.examinersQuery.data ?? []}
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
        examiners={ctrl.examinersQuery.data ?? []}
        gradeRows={ctrl.gradeRows}
        gradingError={ctrl.gradingError}
        canGrade={canGrade}
        isUpdating={ctrl.isUpdating}
        isSavingDraft={ctrl.isSavingDraft}
        isSubmittingGrades={ctrl.isSubmittingGrades}
        onClose={() => {
          ctrl.closeDefenseDetail();
        }}
        onUpdateDefense={ctrl.updateDefense}
        onUpdateRow={ctrl.updateGradeRow}
        onApplyGroupMarks={ctrl.applyGroupMarksToAllDrafts}
        onSaveDraft={() => void ctrl.saveDraftGrades()}
        onSubmitGrades={() => void ctrl.submitFinalGrades()}
      />
    </div>
  );
}
