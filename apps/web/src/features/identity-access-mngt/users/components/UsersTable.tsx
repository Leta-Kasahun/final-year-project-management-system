"use client";

import {
  KeyRound,
  MoreVertical,
  Pencil,
  Shield,
  UserCheck,
  UserCog,
  UserX,
} from "lucide-react";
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
import { ROLE_LABELS } from "@/constants";
import {
  ErrorAlert,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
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
                  <SearchHighlight
                    text={`${user.firstName} ${user.lastName}`}
                    query={searchQuery}
                  />
                </TableCell>
                <TableCell className="font-mono text-sm text-[#334155]">
                  <SearchHighlight text={user.username} query={searchQuery} />
                </TableCell>
                <TableCell>
                  <Badge className="rounded-none border border-[#E2E8F0] bg-[#F2F2F2] text-[#0F172A] hover:bg-[#F2F2F2]">
                    {ROLE_LABELS[user.role]}
                  </Badge>
                </TableCell>
                <TableCell className="text-[#334155]">
                  <SearchHighlight text={user.email} query={searchQuery} />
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
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          aria-label={`Actions for ${user.username}`}
                          className="inline-flex size-8 items-center justify-center text-[#334155] hover:bg-[#EAF7FE] hover:text-[#0F172A] cursor-pointer"
                        >
                          <MoreVertical className="size-4" />
                        </button>
                      }
                    />
                    <DropdownMenuContent
                      align="end"
                      className="w-48 rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
                    >
                      <DropdownMenuItem
                        onClick={() => onEdit(user)}
                        className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                      >
                        <Pencil className="size-4 text-[#3A5578]" />
                        <span>Edit</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        onClick={() => onAssignRole(user)}
                        className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                      >
                        <Shield className="size-4 text-[#3A5578]" />
                        <span>Assign Role</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        onClick={() => onReassignRole(user)}
                        className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                      >
                        <UserCog className="size-4 text-[#3A5578]" />
                        <span>Reassign Role</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        onClick={() => onResetPassword(user)}
                        className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                      >
                        <KeyRound className="size-4 text-[#3A5578]" />
                        <span>Reset Password</span>
                      </DropdownMenuItem>

                      {user.id !== currentUserId ? (
                        <>
                          <DropdownMenuSeparator className="my-1 bg-[#E2E8F0]" />
                          <DropdownMenuItem
                            variant={user.isActive ? "destructive" : "default"}
                            onClick={() => onToggleStatus(user)}
                            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm"
                          >
                            {user.isActive ? (
                              <>
                                <UserX className="size-4" />
                                <span>Deactivate</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="size-4" />
                                <span>Activate</span>
                              </>
                            )}
                          </DropdownMenuItem>
                        </>
                      ) : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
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
