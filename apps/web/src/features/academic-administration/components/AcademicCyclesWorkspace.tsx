"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderKanban, Plus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES, USER_ROLES } from "@/constants";
import {
  ComingSoonCard,
  DashboardSkeleton,
  FilterMenu,
  TableToolbar,
} from "@/shared/components";
import { useAuthStore } from "@/stores";
import { useAcademicCyclesController } from "../hooks/use-academic-cycles-controller";
import {
  CYCLE_STATUS_FILTER_OPTIONS,
  type CycleStatusFilter,
} from "../utils/academic-cycles.util";
import { CreateCycleDialog } from "./CreateCycleDialog";
import { CyclesTable } from "./CyclesTable";
import { DeleteCycleDialog } from "./DeleteCycleDialog";
import { RegisterStudentDialog } from "./RegisterStudentDialog";

export default function AcademicCyclesWorkspace() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.user);
  const ctrl = useAcademicCyclesController();

  if (!currentUser) {
    return <DashboardSkeleton />;
  }

  if (currentUser.role !== USER_ROLES.DEPARTMENT_HEAD) {
    return (
      <ComingSoonCard
        title="Access Restricted"
        description="Academic cycle management is only available to the Department Head."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-h1">Academic Cycles</h1>
        <p className="text-body">
          Manage academic cycles and register students into active cohorts.
        </p>
      </div>

      <TableToolbar
        search={ctrl.search}
        onSearchChange={ctrl.setSearch}
        searchPlaceholder="Search cycles..."
        filters={
          <FilterMenu
            value={ctrl.statusFilter}
            onValueChange={(value) =>
              ctrl.setStatusFilter(value as CycleStatusFilter)
            }
            options={CYCLE_STATUS_FILTER_OPTIONS}
            label="Status"
            ariaLabel="Filter cycles by status"
            searchPlaceholder="Filter status..."
          />
        }
        actions={
          <>
            <Link
              href={ROUTES.ACADEMIC_GROUPS}
              className="inline-flex h-10 items-center gap-2 border border-border-default bg-bg-surface px-4 text-sm font-medium text-text-primary transition-colors hover:bg-bg-hover"
            >
              <FolderKanban className="size-4" />
              <span>Project Groups</span>
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={() => ctrl.openRegisterDialog()}
              className="h-10 rounded-none border-border-default bg-bg-surface px-4 text-text-primary hover:bg-bg-hover"
            >
              <UserPlus className="size-4" />
              <span>Register Students</span>
            </Button>
            <Button
              type="button"
              onClick={() => ctrl.setCreateOpen(true)}
              className="h-10 rounded-none bg-brand-primary px-4 text-white hover:bg-brand-hover"
            >
              <Plus className="size-4" />
              <span>New Cycle</span>
            </Button>
          </>
        }
      />

      <CyclesTable
        cycles={ctrl.filteredCycles}
        todayIso={ctrl.todayIso}
        isLoading={ctrl.cyclesQuery.isLoading}
        error={ctrl.cyclesQuery.error}
        searchQuery={ctrl.search}
        hasActiveFilters={ctrl.hasActiveFilters}
        sortBy={ctrl.sortBy}
        sortOrder={ctrl.sortOrder}
        onSort={ctrl.handleSort}
        onResetFilters={ctrl.resetFilters}
        onRegisterInCycle={ctrl.openRegisterDialog}
        onManageGroups={(cycleId) =>
          router.push(`${ROUTES.ACADEMIC_GROUPS}?cycleId=${cycleId}`)
        }
        onEditCycle={ctrl.setEditingCycle}
        onDeleteCycle={ctrl.setDeletingCycle}
      />

      <CreateCycleDialog
        key={ctrl.editingCycle?.id ?? (ctrl.createOpen ? "create" : "closed")}
        open={ctrl.cycleDialogOpen}
        onOpenChange={ctrl.handleCycleDialogOpenChange}
        cycle={ctrl.editingCycle}
        onCreated={ctrl.resetFilters}
      />

      <DeleteCycleDialog
        cycle={ctrl.deletingCycle}
        onClose={() => ctrl.setDeletingCycle(null)}
      />

      <RegisterStudentDialog
        open={ctrl.registerOpen}
        onOpenChange={ctrl.handleRegisterOpenChange}
        initialCycleId={ctrl.registerInitialCycleId}
        cycleOptions={ctrl.cycleOptions}
        studentOptions={ctrl.studentOptions}
        isLoadingCycles={ctrl.cyclesQuery.isLoading}
        isLoadingStudents={ctrl.studentsQuery.isLoading}
        cyclesError={ctrl.cyclesQuery.error}
        studentsError={ctrl.studentsQuery.error}
      />
    </div>
  );
}
