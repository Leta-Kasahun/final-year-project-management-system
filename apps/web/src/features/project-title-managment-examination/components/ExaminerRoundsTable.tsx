"use client";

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
  ErrorAlert,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
} from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";
import { formatDisplayDate } from "@/shared/utils";
import type { TitleRoundItem, TitleRoundStatus } from "../types";
import { TablePagination } from "./TablePagination";
import { TitleStatusBadge } from "./TitleStatusBadge";

interface ExaminerRoundsTableProps {
  rounds: readonly TitleRoundItem[];
  pagination?: PaginationMetadata | undefined;
  isLoading: boolean;
  error: unknown;
  searchQuery?: string;
  hasActiveFilters: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSort: (field: string) => void;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
  onInspectRound: (roundId: string, status: TitleRoundStatus) => void;
}

export function ExaminerRoundsTable({
  rounds,
  pagination,
  isLoading,
  error,
  searchQuery,
  hasActiveFilters,
  sortBy,
  sortOrder,
  onSort,
  onPageChange,
  onResetFilters,
  onInspectRound,
}: ExaminerRoundsTableProps) {
  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) {
    return <ErrorAlert error={error} title="Unable to load title rounds" />;
  }

  return (
    <div className="border border-border-default bg-bg-surface">
      <Table>
        <TableHeader>
          <TableRow className="border-border-default bg-secondary hover:bg-secondary">
            <TableHead className="font-semibold text-text-primary">
              Group
            </TableHead>
            <SortableTableHead
              label="Round"
              field="roundNumber"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-text-primary">
              Submitted Titles
            </TableHead>
            <SortableTableHead
              label="Status"
              field="status"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Submitted"
              field="submittedAt"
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
          {rounds.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="py-10 text-center text-sm text-text-secondary"
              >
                {hasActiveFilters ? (
                  <div className="space-y-2">
                    <p>No title rounds match your current search or filter.</p>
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
                  "No title submission rounds found."
                )}
              </TableCell>
            </TableRow>
          ) : (
            rounds.map((round) => (
              <TableRow
                key={round.id}
                className="border-border-default hover:bg-bg-hover"
              >
                <TableCell className="font-medium text-text-primary">
                  <div>
                    <SearchHighlight
                      text={round.group.name}
                      query={searchQuery}
                    />
                  </div>
                  <span className="text-xs text-text-secondary">
                    {round.group.academicCycle.name}
                  </span>
                </TableCell>
                <TableCell className="font-medium text-text-body">
                  Round {round.roundNumber}
                </TableCell>
                <TableCell className="max-w-md">
                  <ul className="space-y-1 text-xs text-text-body">
                    {round.titles.map((item) => (
                      <li key={item.id} className="truncate">
                        {item.slotIndex}.{" "}
                        <SearchHighlight text={item.title} query={searchQuery} />
                      </li>
                    ))}
                  </ul>
                </TableCell>
                <TableCell>
                  <TitleStatusBadge kind="round" status={round.status} />
                </TableCell>
                <TableCell className="text-sm text-text-secondary">
                  {round.submittedAt
                    ? formatDisplayDate(round.submittedAt)
                    : "—"}
                </TableCell>
                <TableCell className="text-right">
                  {round.decision ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onInspectRound(round.id, round.status)}
                      className="h-8 cursor-pointer rounded-none border-border-default px-3 text-text-primary hover:bg-bg-hover"
                    >
                      View
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onInspectRound(round.id, round.status)}
                      className="h-8 cursor-pointer rounded-none bg-brand-primary px-3 text-white hover:bg-brand-hover"
                    >
                      Examine
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <TablePagination pagination={pagination} onPageChange={onPageChange} />
    </div>
  );
}
