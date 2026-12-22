"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "@/constants";
import { useDebounce } from "@/hooks";
import {
  AccessRestrictedState,
  DashboardSkeleton,
  FilterMenu,
  PageHeader,
  TableToolbar,
} from "@/shared/components";
import { useAuthStore } from "@/stores";
import {
  useResetUserPassword,
  useUpdateUserStatus,
  useUsers,
} from "../hooks";
import type { UserCredentialsResult, UserItem } from "../types";
import { AssignRoleDialog, type RoleActionTarget } from "./AssignRoleDialog";
import { EditUserDialog } from "./EditUserDialog";
import { NewUserDialog } from "./NewUserDialog";
import { ResetPasswordDialog } from "./ResetPasswordDialog";
import { UsersTable } from "./UsersTable";

const ALL_ROLES_VALUE = "ALL";

const ROLE_FILTER_OPTIONS = [
  { label: "All Roles", value: ALL_ROLES_VALUE },
  ...Object.values(USER_ROLES).map((role) => ({
    label: ROLE_LABELS[role],
    value: role,
  })),
];

export function UsersWorkspace() {
  const currentUser = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES_VALUE);
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [newOpen, setNewOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [roleTarget, setRoleTarget] = useState<RoleActionTarget | null>(null);
  const [resetResult, setResetResult] = useState<UserCredentialsResult | null>(
    null,
  );

  const debouncedSearch = useDebounce(search, 300);

  const usersQuery = useUsers({
    page,
    limit,
    sortBy,
    sortOrder,
    ...(roleFilter !== ALL_ROLES_VALUE ? { role: roleFilter as UserRole } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const statusMutation = useUpdateUserStatus();
  const resetMutation = useResetUserPassword();

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setPage(1);
  };

  if (!currentUser) {
    return <DashboardSkeleton />;
  }

  if (currentUser.role !== USER_ROLES.SUPER_ADMIN) {
    return (
      <AccessRestrictedState description="User management is only available to the Super Admin." />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="User Management"
        description="Manage accounts, role assignments, password resets, and user status."
      />

      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search users..."
        filters={
          <FilterMenu
            value={roleFilter}
            onValueChange={(val) => {
              setRoleFilter(val);
              setPage(1);
            }}
            options={ROLE_FILTER_OPTIONS}
            label="Role"
            ariaLabel="Filter by role"
            searchPlaceholder="Search roles..."
          />
        }
        actions={
          <Button
            type="button"
            onClick={() => setNewOpen(true)}
            className="h-10 rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8] cursor-pointer"
          >
            <Plus className="size-4" />
            <span>New User</span>
          </Button>
        }
      />

      <UsersTable
        users={usersQuery.data?.data ?? []}
        pagination={usersQuery.data?.pagination}
        isLoading={usersQuery.isLoading}
        error={usersQuery.error}
        searchQuery={debouncedSearch}
        sortBy={sortBy}
        sortOrder={sortOrder}
        currentUserId={currentUser.id}
        onSort={handleSort}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        onEdit={setEditingUser}
        onAssignRole={(target) => setRoleTarget({ user: target, mode: "assign" })}
        onReassignRole={(target) =>
          setRoleTarget({ user: target, mode: "reassign" })
        }
        onResetPassword={(target) => {
          resetMutation.mutate(target.id, {
            onSuccess: (data) => setResetResult(data),
          });
        }}
        onToggleStatus={(target) => {
          statusMutation.mutate({
            id: target.id,
            isActive: !target.isActive,
          });
        }}
      />

      <NewUserDialog open={newOpen} onOpenChange={setNewOpen} />
      <EditUserDialog user={editingUser} onClose={() => setEditingUser(null)} />
      <AssignRoleDialog
        target={roleTarget}
        onClose={() => setRoleTarget(null)}
      />
      <ResetPasswordDialog
        result={resetResult}
        onClose={() => setResetResult(null)}
      />
    </div>
  );
}
