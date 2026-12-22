"use client";

import {
  KeyRound,
  Pencil,
  Shield,
  UserCheck,
  UserCog,
  UserX,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLE_LABELS } from "@/constants";
import {
  DataPagination,
  ErrorAlert,
  RowActionMenu,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
  type RowActionItem,
} from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";
import { formatDisplayDate } from "@/shared/utils";
import type { UserItem } from "../types";

interface UsersTableProps {
  users: readonly UserItem[];
  pagination?: PaginationMetadata | undefined;
  isLoading: boolean;
  error: unknown;
  searchQuery?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  currentUserId?: string;
  onSort: (field: string) => void;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  onEdit: (user: UserItem) => void;
  onAssignRole: (user: UserItem) => void;
  onReassignRole: (user: UserItem) => void;
  onResetPassword: (user: UserItem) => void;
  onToggleStatus: (user: UserItem) => void;
}

export function UsersTable({
  users,
  pagination,
  isLoading,
  error,
  searchQuery,
  sortBy,
  sortOrder,
  currentUserId,
  onSort,
  onPageChange,
  onLimitChange,
  onEdit,
  onAssignRole,
  onReassignRole,
  onResetPassword,
  onToggleStatus,
}: UsersTableProps) {
  if (isLoading) {
    return <TableSkeleton rows={6} />;
  }

  if (error) {
    return <ErrorAlert error={error} title="Unable to load users" />;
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
              label="Role"
              field="role"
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
            <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {users.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="py-10 text-center text-sm text-[#64748B]"
              >
                No users found.
              </TableCell>
            </TableRow>
          ) : (
            users.map((user) => (
              <TableRow
                key={user.id}
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell className="font-medium text-[#0F172A]">
                  <div
                    className="max-w-[13rem] truncate"
                    title={`${user.firstName} ${user.lastName}`}
                  >
                    <SearchHighlight
                      text={`${user.firstName} ${user.lastName}`}
                      query={searchQuery}
                    />
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm text-[#334155]">
                  <div className="max-w-[10rem] truncate" title={user.username}>
                    <SearchHighlight text={user.username} query={searchQuery} />
                  </div>
                </TableCell>
                <TableCell>
                  <Badge className="rounded-none border border-[#E2E8F0] bg-[#F2F2F2] text-[#0F172A] hover:bg-[#F2F2F2]">
                    {ROLE_LABELS[user.role]}
                  </Badge>
                </TableCell>
                <TableCell className="text-[#334155]">
                  <div className="max-w-[15rem] truncate" title={user.email}>
                    <SearchHighlight text={user.email} query={searchQuery} />
                  </div>
                </TableCell>
                <TableCell>
                  {user.isActive ? (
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
                  {formatDisplayDate(user.createdAt)}
                </TableCell>
                <TableCell className="text-right">
                  <RowActionMenu
                    ariaLabel={`Actions for ${user.username}`}
                    items={[
                      {
                        label: "Edit",
                        icon: <Pencil className="size-4" />,
                        onClick: () => onEdit(user),
                      },
                      {
                        label: "Assign Role",
                        icon: <Shield className="size-4" />,
                        onClick: () => onAssignRole(user),
                      },
                      {
                        label: "Reassign Role",
                        icon: <UserCog className="size-4" />,
                        onClick: () => onReassignRole(user),
                      },
                      {
                        label: "Reset Password",
                        icon: <KeyRound className="size-4" />,
                        onClick: () => onResetPassword(user),
                      },
                      ...(user.id !== currentUserId
                        ? [
                            {
                              label: user.isActive ? "Deactivate" : "Activate",
                              icon: user.isActive ? (
                                <UserX className="size-4" />
                              ) : (
                                <UserCheck className="size-4" />
                              ),
                              variant: user.isActive
                                ? ("destructive" as const)
                                : ("default" as const),
                              separatorBefore: true,
                              onClick: () => onToggleStatus(user),
                            },
                          ]
                        : []),
                    ] satisfies RowActionItem[]}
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
          label="users"
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      ) : null}
    </div>
  );
}
