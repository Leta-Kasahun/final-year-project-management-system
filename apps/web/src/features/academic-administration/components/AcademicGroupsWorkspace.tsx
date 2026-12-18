"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { USER_ROLES } from "@/constants";
import {
  ComingSoonCard,
  DashboardSkeleton,
  FilterMenu,
  TableToolbar,
} from "@/shared/components";
import { useAuthStore } from "@/stores";
import { useAcademicGroupsController } from "../hooks/use-academic-groups-controller";
import {
  ADVISOR_FILTER_OPTIONS,
  type AdvisorFilter,
} from "../utils/academic-groups.util";
import { CreateGroupDialog } from "./CreateGroupDialog";
import { GroupsTable } from "./GroupsTable";
import { ManageGroupDialog } from "./ManageGroupDialog";

export default function AcademicGroupsWorkspace() {
  const currentUser = useAuthStore((s) => s.user);
  const ctrl = useAcademicGroupsController();

  if (!currentUser) {
    return <DashboardSkeleton />;
  }

  if (currentUser.role !== USER_ROLES.DEPARTMENT_HEAD) {
    return (
      <ComingSoonCard
        title="Access Restricted"
        description="Project group management is only available to the Department Head."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-h1">Project Groups</h1>
        <p className="text-body">
          Create groups, manage members, designate leaders, and assign advisors.
        </p>
      </div>

      <TableToolbar
        search={ctrl.search}
        onSearchChange={ctrl.setSearch}
        searchPlaceholder="Search groups, leaders, or advisors..."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <FilterMenu
              value={ctrl.cycleFilter}
              onValueChange={ctrl.setCycleFilter}
              options={ctrl.cycleFilterOptions}
              label="Cycle"
              ariaLabel="Filter groups by academic cycle"
              searchPlaceholder="Search cycles..."
            />
            <FilterMenu
              value={ctrl.advisorFilter}
              onValueChange={(value) =>
                ctrl.setAdvisorFilter(value as AdvisorFilter)
              }
              options={ADVISOR_FILTER_OPTIONS}
              label="Advisor"
              ariaLabel="Filter groups by advisor status"
              searchPlaceholder="Filter advisor..."
            />
          </div>
        }
        actions={
          <Button
            type="button"
            onClick={() => ctrl.setCreateOpen(true)}
            className="h-10 rounded-none bg-brand-primary px-4 text-white hover:bg-brand-hover"
          >
            <Plus className="size-4" />
            <span>New Group</span>
          </Button>
        }
      />

      <GroupsTable
        groups={ctrl.filteredGroups}
        isLoading={ctrl.groupsQuery.isLoading}
        error={ctrl.groupsQuery.error}
        searchQuery={ctrl.search}
        hasActiveFilters={ctrl.hasActiveFilters}
        sortBy={ctrl.sortBy}
        sortOrder={ctrl.sortOrder}
        onSort={ctrl.handleSort}
        onResetFilters={ctrl.resetFilters}
        onManageGroup={ctrl.openManageGroup}
      />

      <CreateGroupDialog
        open={ctrl.createOpen}
        onOpenChange={ctrl.setCreateOpen}
        defaultCycleId={ctrl.defaultCycleId}
        cycleOptions={ctrl.cycleSelectOptions}
        isLoadingCycles={ctrl.cyclesQuery.isLoading}
        cyclesError={ctrl.cyclesQuery.error}
        onCreated={ctrl.resetFilters}
      />

      <ManageGroupDialog
        key={ctrl.managingGroup?.id ?? "none"}
        group={ctrl.managingGroup}
        onClose={ctrl.closeManageGroup}
        advisorOptions={ctrl.advisorOptions}
        advisorsError={ctrl.advisorsQuery.error}
      />
    </div>
  );
}
