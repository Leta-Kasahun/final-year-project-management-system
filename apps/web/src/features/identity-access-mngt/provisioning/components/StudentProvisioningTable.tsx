"use client";

import { Badge } from "@/components/ui/badge";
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
  onLimitChange?: (limit: number) => void;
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
  onLimitChange,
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
                  <div
                    className="max-w-[13rem] truncate"
                    title={`${student.firstName} ${student.lastName}`}
                  >
                    <SearchHighlight
                      text={`${student.firstName} ${student.lastName}`}
                      query={searchQuery}
                    />
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm text-[#334155]">
                  <div
                    className="max-w-[10rem] truncate"
                    title={student.username}
                  >
                    <SearchHighlight text={student.username} query={searchQuery} />
                  </div>
                </TableCell>
                <TableCell className="text-[#334155]">
                  <div
                    className="max-w-[10rem] truncate"
                    title={student.studentId}
                  >
                    <SearchHighlight text={student.studentId} query={searchQuery} />
                  </div>
                </TableCell>
                <TableCell className="text-[#334155]">
                  <div className="max-w-[15rem] truncate" title={student.email}>
                    <SearchHighlight text={student.email} query={searchQuery} />
                  </div>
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
        <DataPagination
          pagination={pagination}
          label="students"
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      ) : null}
    </div>
  );
}
