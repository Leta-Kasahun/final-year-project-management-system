"use client";

import { useState } from "react";
import { FolderKanban, Pencil, Trash2, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  DataPagination,
  ErrorAlert,
  RowActionMenu,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
  type RowActionItem,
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
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  if (isLoading) {
    return <TableSkeleton rows={5} />;
  }

  if (error) {
    return <ErrorAlert error={error} title="Unable to load academic cycles" />;
  }

  const totalPages = Math.max(1, Math.ceil(cycles.length / limit));
  const safePage = Math.min(page, totalPages);
  const visibleCycles = cycles.slice((safePage - 1) * limit, safePage * limit);

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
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
            <TableHead className="font-semibold text-[#0F172A]">
              Status
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Registered
            </TableHead>
            <SortableTableHead
              label="Created"
              field="createdAt"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cycles.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="py-10 text-center text-sm text-[#64748B]"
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
            visibleCycles.map((cycle) => {
              const status = getCycleStatus(cycle, todayIso);
              const isCompleted = status === "COMPLETED";

              return (
                <TableRow
                  key={cycle.id}
                  className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                >
                  <TableCell className="font-medium text-[#0F172A]">
                    <div className="max-w-[16rem] truncate" title={cycle.name}>
                      <SearchHighlight text={cycle.name} query={searchQuery} />
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {formatDisplayDate(cycle.startDate) || "—"}
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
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
                  <TableCell className="text-[#334155]">
                    {cycle._count?.registrations ?? 0}
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {formatDisplayDate(cycle.createdAt) || "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActionMenu
                      ariaLabel={`Actions for ${cycle.name}`}
                      items={[
                        {
                          label: "Edit Cycle",
                          icon: <Pencil className="size-4" />,
                          onClick: () => onEditCycle(cycle),
                        },
                        ...(!isCompleted
                          ? [
                              {
                                label: "Register Students",
                                icon: <UserPlus className="size-4" />,
                                onClick: () => onRegisterInCycle(cycle.id),
                              },
                            ]
                          : []),
                        {
                          label: "Manage Groups",
                          icon: <FolderKanban className="size-4" />,
                          onClick: () => onManageGroups(cycle.id),
                        },
                        {
                          label: "Delete Cycle",
                          icon: <Trash2 className="size-4" />,
                          variant: "destructive",
                          separatorBefore: true,
                          onClick: () => onDeleteCycle(cycle),
                        },
                      ] satisfies RowActionItem[]}
                    />
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {cycles.length > 0 ? (
        <DataPagination
          pagination={{
            page: safePage,
            limit,
            total: cycles.length,
            totalPages,
          }}
          label="cycles"
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      ) : null}
    </div>
  );
}
