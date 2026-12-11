"use client";

import { Eye } from "lucide-react";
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
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSort: (field: string) => void;
  onPageChange: (page: number) => void;
  onInspectRound: (roundId: string, status: TitleRoundStatus) => void;
}

export function ExaminerRoundsTable({
  rounds,
  pagination,
  isLoading,
  error,
  searchQuery,
  sortBy,
  sortOrder,
  onSort,
  onPageChange,
  onInspectRound,
}: ExaminerRoundsTableProps) {
  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorAlert error={error} title="Unable to load title rounds" />;

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <TableHead className="font-semibold text-[#0F172A]">Group</TableHead>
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
            <TableHead className="text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {rounds.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="py-10 text-center text-sm text-[#64748B]"
              >
                No title submission rounds found.
              </TableCell>
            </TableRow>
          ) : (
            rounds.map((round) => (
              <TableRow
                key={round.id}
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell className="font-medium text-[#0F172A]">
                  <div>
                    <SearchHighlight
                      text={round.group.name}
                      query={searchQuery}
                    />
                  </div>
                  <span className="text-xs text-[#64748B]">
                    {round.group.academicCycle.name}
                  </span>
                </TableCell>
                <TableCell className="font-medium text-[#334155]">
                  Round {round.roundNumber}
                </TableCell>
                <TableCell className="max-w-sm">
                  <ul className="space-y-0.5 text-xs text-[#334155]">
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
                <TableCell className="text-sm text-[#64748B]">
                  {round.submittedAt
                    ? formatDisplayDate(round.submittedAt)
                    : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onInspectRound(round.id, round.status)}
                    className="h-8 rounded-none bg-[#48B5E8] px-3 text-white hover:bg-[#279FD8] cursor-pointer"
                  >
                    <Eye className="size-3.5" />
                    <span>
                      {round.decision ? "View" : "Examine"}
                    </span>
                  </Button>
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
