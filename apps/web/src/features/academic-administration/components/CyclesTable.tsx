"use client";

import { FolderKanban, MoreVertical, Pencil, Trash2, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib";
import {
  ErrorAlert,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import type { AcademicCycle } from "../types";
import {
  CYCLE_STATUS_LABELS,
  getCycleStatus,
  type CycleSortField,
  type CycleStatus,
  type SortOrder,
} from "../utils/academic-cycles.util";

interface CyclesTableProps {
  cycles: readonly AcademicCycle[];
  todayIso: string;
  isLoading: boolean;
  error: unknown;
  searchQuery: string;
  hasActiveFilters: boolean;
  sortBy: CycleSortField;
  sortOrder: SortOrder;
  onSort: (field: string) => void;
  onResetFilters: () => void;
  onRegisterInCycle: (cycleId: string) => void;
  onManageGroups: (cycleId: string) => void;
  onEditCycle: (cycle: AcademicCycle) => void;
  onDeleteCycle: (cycle: AcademicCycle) => void;
}

const STATUS_BADGE_STYLES: Record<CycleStatus, string> = {
  ACTIVE: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  UPCOMING: "border-border-default bg-bg-main text-[#3A5578]",
  COMPLETED: "border-border-default bg-secondary text-text-secondary",
};

export function CyclesTable({
  cycles,
  todayIso,
  isLoading,
  error,
  searchQuery,
  hasActiveFilters,
  sortBy,
  sortOrder,
  onSort,
  onResetFilters,
  onRegisterInCycle,
  onManageGroups,
  onEditCycle,
  onDeleteCycle,
}: CyclesTableProps) {
  if (isLoading) {
    return <TableSkeleton rows={5} />;
  }

  if (error) {
    return <ErrorAlert error={error} title="Unable to load academic cycles" />;
  }

  return (
    <div className="border border-border-default bg-bg-surface">
      <Table>
        <TableHeader>
          <TableRow className="border-border-default bg-secondary hover:bg-secondary">
            <SortableTableHead
              label="Cycle Name"
              field="name"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Start Date"
              field="startDate"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="End Date"
              field="endDate"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-text-primary">
              Status
            </TableHead>
            <TableHead className="font-semibold text-text-primary">
              Registered
            </TableHead>
            <SortableTableHead
              label="Created"
              field="createdAt"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="text-right font-semibold text-text-primary">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cycles.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="py-10 text-center text-sm text-text-secondary"
              >
                {hasActiveFilters ? (
                  <div className="space-y-2">
                    <p>No academic cycles match your current search or filter.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={onResetFilters}
                      className="rounded-none"
                    >
                      Clear filters
                    </Button>
                  </div>
                ) : (
                  "No academic cycles created yet. Create a cycle to begin student registration."
                )}
              </TableCell>
            </TableRow>
          ) : (
            cycles.map((cycle) => {
              const status = getCycleStatus(cycle, todayIso);
              const isCompleted = status === "COMPLETED";

              return (
                <TableRow
                  key={cycle.id}
                  className="border-border-default hover:bg-bg-hover"
                >
                  <TableCell className="font-medium text-text-primary">
                    <SearchHighlight text={cycle.name} query={searchQuery} />
                  </TableCell>
                  <TableCell className="text-text-body">
                    {formatDisplayDate(cycle.startDate) || "—"}
                  </TableCell>
                  <TableCell className="text-text-body">
                    {formatDisplayDate(cycle.endDate) || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "rounded-none font-medium",
                        STATUS_BADGE_STYLES[status],
                      )}
                    >
                      {CYCLE_STATUS_LABELS[status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-text-body">
                    {cycle._count?.registrations ?? 0}
                  </TableCell>
                  <TableCell className="text-text-secondary">
                    {formatDisplayDate(cycle.createdAt) || "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <button
                            type="button"
                            aria-label={`Actions for ${cycle.name}`}
                            className="inline-flex size-8 cursor-pointer items-center justify-center text-text-body hover:bg-[#EAF7FE] hover:text-text-primary"
                          >
                            <MoreVertical className="size-4" />
                          </button>
                        }
                      />
                      <DropdownMenuContent
                        align="end"
                        className="w-48 rounded-none border-border-default bg-bg-surface p-1 text-text-primary shadow-md"
                      >
                        <DropdownMenuItem
                          onClick={() => onEditCycle(cycle)}
                          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-text-primary"
                        >
                          <Pencil className="size-4 text-[#3A5578]" />
                          <span>Edit Cycle</span>
                        </DropdownMenuItem>

                        {!isCompleted ? (
                          <DropdownMenuItem
                            onClick={() => onRegisterInCycle(cycle.id)}
                            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-text-primary"
                          >
                            <UserPlus className="size-4 text-[#3A5578]" />
                            <span>Register Students</span>
                          </DropdownMenuItem>
                        ) : null}

                        <DropdownMenuItem
                          onClick={() => onManageGroups(cycle.id)}
                          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-text-primary"
                        >
                          <FolderKanban className="size-4 text-[#3A5578]" />
                          <span>Manage Groups</span>
                        </DropdownMenuItem>

                        <DropdownMenuSeparator className="my-1 bg-border-default" />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => onDeleteCycle(cycle)}
                          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm"
                        >
                          <Trash2 className="size-4" />
                          <span>Delete Cycle</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
