"use client";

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
  if (isLoading) {
    return <TableSkeleton rows={5} />;
  }

  if (error) {
    return <ErrorAlert error={error} title="Unable to load project groups" />;
  }

  return (
    <div className="border border-border-default bg-bg-surface">
      <Table>
        <TableHeader>
          <TableRow className="border-border-default bg-secondary hover:bg-secondary">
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
            <TableHead className="font-semibold text-text-primary">
              Leader
            </TableHead>
            <SortableTableHead
              label="Members"
              field="members"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-text-primary">
              Advisor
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
          {groups.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="py-10 text-center text-sm text-text-secondary"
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
            groups.map((group) => {
              const leader = getGroupLeader(group);
              const advisor = getGroupAdvisor(group);

              return (
                <TableRow
                  key={group.id}
                  className="border-border-default hover:bg-bg-hover"
                >
                  <TableCell className="font-medium text-text-primary">
                    <SearchHighlight text={group.name} query={searchQuery} />
                  </TableCell>
                  <TableCell className="text-text-body">
                    <SearchHighlight
                      text={group.academicCycle.name}
                      query={searchQuery}
                    />
                  </TableCell>
                  <TableCell className="text-text-body">
                    {leader ? (
                      <div>
                        <span className="font-medium text-text-primary">
                          <SearchHighlight
                            text={formatPersonName(leader.student.user)}
                            query={searchQuery}
                          />
                        </span>
                        {leader.student.user.studentId ? (
                          <span className="ml-1.5 text-xs text-text-secondary">
                            ({leader.student.user.studentId})
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <Badge
                        variant="outline"
                        className="rounded-none border-border-default bg-bg-main text-text-secondary"
                      >
                        Not designated
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="rounded-none border-border-default bg-secondary font-medium text-text-primary"
                    >
                      {group.members.length} / 5
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {advisor ? (
                      <span className="font-medium text-text-primary">
                        <SearchHighlight
                          text={formatPersonName(advisor)}
                          query={searchQuery}
                        />
                      </span>
                    ) : (
                      <Badge
                        variant="outline"
                        className="rounded-none border-border-default bg-bg-main text-text-secondary"
                      >
                        Unassigned
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-text-secondary">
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
    </div>
  );
}
