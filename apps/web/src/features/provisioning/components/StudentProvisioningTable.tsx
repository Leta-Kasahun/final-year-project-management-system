"use client";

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
import {
  ErrorAlert,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
} from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";
import { formatDisplayDate } from "@/shared/utils";
import type { ProvisionedStudent } from "../types";

interface StudentProvisioningTableProps {
  students: readonly ProvisionedStudent[];
  pagination?: PaginationMetadata | undefined;
  isLoading: boolean;
  error: unknown;
  searchQuery?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSort: (field: string) => void;
  onPageChange: (page: number) => void;
}

export function StudentProvisioningTable({
  students,
  pagination,
  isLoading,
  error,
  searchQuery,
  sortBy,
  sortOrder,
  onSort,
  onPageChange,
}: StudentProvisioningTableProps) {
  if (isLoading) {
    return <TableSkeleton rows={6} />;
  }

  if (error) {
    return <ErrorAlert error={error} title="Unable to load students" />;
  }

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <SortableTableHead
              label="Name"
              field="firstName"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Username"
              field="username"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Student ID"
              field="studentId"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Email"
              field="email"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-[#0F172A]">
              Setup
            </TableHead>
            <SortableTableHead
              label="Status"
              field="isActive"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Created"
              field="createdAt"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
          </TableRow>
        </TableHeader>

        <TableBody>
          {students.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="py-10 text-center text-sm text-[#64748B]"
              >
                No provisioned students found.
              </TableCell>
            </TableRow>
          ) : (
            students.map((student) => (
              <TableRow
                key={student.id}
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell className="font-medium text-[#0F172A]">
                  <SearchHighlight
                    text={`${student.firstName} ${student.lastName}`}
                    query={searchQuery}
                  />
                </TableCell>
                <TableCell className="font-mono text-sm text-[#334155]">
                  <SearchHighlight text={student.username} query={searchQuery} />
                </TableCell>
                <TableCell className="text-[#334155]">
                  <SearchHighlight text={student.studentId} query={searchQuery} />
                </TableCell>
                <TableCell className="text-[#334155]">
                  <SearchHighlight text={student.email} query={searchQuery} />
                </TableCell>
                <TableCell>
                  {student.firstLoginCompleted ? (
                    <Badge className="rounded-none border border-[#E2E8F0] bg-[#EAF7FE] text-[#3A5578] hover:bg-[#EAF7FE]">
                      Completed
                    </Badge>
                  ) : (
                    <Badge className="rounded-none border border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B] hover:bg-[#F2F2F2]">
                      Pending
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {student.isActive ? (
                    <Badge className="rounded-none border border-[#E2E8F0] bg-[#EAF7FE] text-[#3A5578] hover:bg-[#EAF7FE]">
                      Active
                    </Badge>
                  ) : (
                    <Badge className="rounded-none border border-[#E2E8F0] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEF2F2]">
                      Inactive
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-[#64748B]">
                  {formatDisplayDate(student.createdAt)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {pagination ? (
        <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-sm text-[#64748B]">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
            total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              className="rounded-none border-[#E2E8F0] text-[#0F172A] hover:bg-[#F0F9FF]"
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              className="rounded-none border-[#E2E8F0] text-[#0F172A] hover:bg-[#F0F9FF]"
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
