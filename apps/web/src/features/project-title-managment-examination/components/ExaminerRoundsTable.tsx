"use client";

import { ClipboardCheck, Eye } from "lucide-react";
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
  DataPagination,
  ErrorAlert,
  RowActionMenu,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
} from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";
import { formatDisplayDate } from "@/shared/utils";
import type { TitleRoundItem, TitleRoundStatus } from "../types";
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
  onLimitChange?: (limit: number) => void;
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
  onLimitChange,
  onResetFilters,
  onInspectRound,
}: ExaminerRoundsTableProps) {
  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) {
    return <ErrorAlert error={error} title="Unable to load title rounds" />;
  }

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <TableHead className="font-semibold text-[#0F172A]">
              Group
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Cycle
            </TableHead>
            <SortableTableHead
              label="Round"
              field="roundNumber"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-[#0F172A]">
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
            <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {rounds.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="py-10 text-center text-sm text-[#64748B]"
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
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell className="font-medium text-[#0F172A]">
                  <div
                    className="max-w-[11rem] truncate"
                    title={round.group.name}
                  >
                    <SearchHighlight
                      text={round.group.name}
                      query={searchQuery}
                    />
                  </div>
                </TableCell>
                <TableCell className="text-[#334155]">
                  <div
                    className="max-w-[10rem] truncate"
                    title={round.group.academicCycle.name}
                  >
                    {round.group.academicCycle.name}
                  </div>
                </TableCell>
                <TableCell className="text-[#334155]">
                  Round {round.roundNumber}
                </TableCell>
                <TableCell>
                  <ul className="max-w-[15rem] space-y-1 text-sm text-[#334155]">
                    {round.titles.map((item) => (
                      <li
                        key={item.id}
                        className="truncate"
                        title={`${item.slotIndex}. ${item.title}`}
                      >
                        {item.slotIndex}.{" "}
                        <SearchHighlight text={item.title} query={searchQuery} />
                      </li>
                    ))}
                  </ul>
                </TableCell>
                <TableCell>
                  <TitleStatusBadge kind="round" status={round.status} />
                </TableCell>
                <TableCell className="text-sm text-[#64748B]">
                  {round.submittedAt
                    ? formatDisplayDate(round.submittedAt)
                    : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <RowActionMenu
                    ariaLabel={`Actions for ${round.group.name} Round ${round.roundNumber}`}
                    items={[
                      {
                        label: round.decision ? "View Decision" : "Examine Round",
                        icon: round.decision ? (
                          <Eye className="size-4" />
                        ) : (
                          <ClipboardCheck className="size-4" />
                        ),
                        onClick: () => onInspectRound(round.id, round.status),
                      },
                    ]}
                  />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {pagination ? (
        <DataPagination
          pagination={pagination}
          label="rounds"
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      ) : null}
    </div>
  );
}
