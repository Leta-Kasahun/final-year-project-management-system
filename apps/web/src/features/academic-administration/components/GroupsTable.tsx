"use client";

import { useState } from "react";
import { Settings2 } from "lucide-react";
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
  DataPagination,
  ErrorAlert,
  RowActionMenu,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import type { ProjectGroup } from "../types";
import {
  formatPersonName,
  getGroupAdvisor,
  getGroupLeader,
  type GroupSortField,
  type SortOrder,
} from "../utils/academic-groups.util";

interface GroupsTableProps {
  groups: readonly ProjectGroup[];
  isLoading: boolean;
  error: unknown;
  searchQuery: string;
  hasActiveFilters: boolean;
  sortBy: GroupSortField;
  sortOrder: SortOrder;
  onSort: (field: string) => void;
  onResetFilters: () => void;
  onManageGroup: (groupId: string) => void;
}

export function GroupsTable({
  groups,
  isLoading,
  error,
  searchQuery,
  hasActiveFilters,
  sortBy,
  sortOrder,
  onSort,
  onResetFilters,
  onManageGroup,
}: GroupsTableProps) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  if (isLoading) {
    return <TableSkeleton rows={5} />;
  }

  if (error) {
    return <ErrorAlert error={error} title="Unable to load project groups" />;
  }

  const totalPages = Math.max(1, Math.ceil(groups.length / limit));
  const safePage = Math.min(page, totalPages);
  const visibleGroups = groups.slice((safePage - 1) * limit, safePage * limit);

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <SortableTableHead
              label="Group Name"
              field="name"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Academic Cycle"
              field="cycle"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-[#0F172A]">
              Leader
            </TableHead>
            <SortableTableHead
              label="Members"
              field="members"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-[#0F172A]">
              Advisor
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
          {groups.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="py-10 text-center text-sm text-[#64748B]"
              >
                {hasActiveFilters ? (
                  <div className="space-y-2">
                    <p>No project groups match your current search or filter.</p>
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
                  "No project groups created yet. Create a group to organize registered students."
                )}
              </TableCell>
            </TableRow>
          ) : (
            visibleGroups.map((group) => {
              const leader = getGroupLeader(group);
              const advisor = getGroupAdvisor(group);

              return (
                <TableRow
                  key={group.id}
                  className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                >
                  <TableCell className="font-medium text-[#0F172A]">
                    <div className="max-w-[13rem] truncate" title={group.name}>
                      <SearchHighlight text={group.name} query={searchQuery} />
                    </div>
                  </TableCell>
                  <TableCell className="text-[#334155]">
                    <div
                      className="max-w-[13rem] truncate"
                      title={group.academicCycle.name}
                    >
                      <SearchHighlight
                        text={group.academicCycle.name}
                        query={searchQuery}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-[#334155]">
                    {leader ? (
                      <div
                        className="max-w-[14rem] truncate"
                        title={
                          leader.student.user.studentId
                            ? `${formatPersonName(leader.student.user)} (${leader.student.user.studentId})`
                            : formatPersonName(leader.student.user)
                        }
                      >
                        <span className="text-[#334155]">
                          <SearchHighlight
                            text={formatPersonName(leader.student.user)}
                            query={searchQuery}
                          />
                        </span>
                        {leader.student.user.studentId ? (
                          <span className="ml-1.5 text-xs text-[#64748B]">
                            ({leader.student.user.studentId})
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <Badge
                        variant="outline"
                        className="rounded-none border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B]"
                      >
                        Not designated
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="rounded-none border-[#E2E8F0] bg-[#F2F2F2] text-[#0F172A]"
                    >
                      {group.members.length} / 5
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[#334155]">
                    {advisor ? (
                      <div
                        className="max-w-[13rem] truncate"
                        title={formatPersonName(advisor)}
                      >
                        <SearchHighlight
                          text={formatPersonName(advisor)}
                          query={searchQuery}
                        />
                      </div>
                    ) : (
                      <Badge
                        variant="outline"
                        className="rounded-none border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B]"
                      >
                        Unassigned
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {formatDisplayDate(group.createdAt) || "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActionMenu
                      ariaLabel={`Actions for ${group.name}`}
                      items={[
                        {
                          label: "Manage Group",
                          icon: <Settings2 className="size-4" />,
                          onClick: () => onManageGroup(group.id),
                        },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {groups.length > 0 ? (
        <DataPagination
          pagination={{
            page: safePage,
            limit,
            total: groups.length,
            totalPages,
          }}
          label="groups"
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
