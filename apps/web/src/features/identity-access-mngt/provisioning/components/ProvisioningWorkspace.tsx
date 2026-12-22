"use client";

import { useState } from "react";
import { Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { USER_ROLES } from "@/constants";
import { useDebounce } from "@/hooks";
import {
  AccessRestrictedState,
  DashboardSkeleton,
  PageHeader,
  TableToolbar,
} from "@/shared/components";
import { useAuthStore } from "@/stores";
import { useProvisionedStudents } from "../hooks";
import { BulkImportDialog } from "./BulkImportDialog";
import { NewStudentDialog } from "./NewStudentDialog";
import { StudentProvisioningTable } from "./StudentProvisioningTable";

export function ProvisioningWorkspace() {
  const user = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [newOpen, setNewOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const studentsQuery = useProvisionedStudents({
    page,
    limit,
    sortBy,
    sortOrder,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setPage(1);
  };

  if (!user) {
    return <DashboardSkeleton />;
  }

  if (user.role !== USER_ROLES.DEPARTMENT_HEAD) {
    return (
      <AccessRestrictedState description="Student provisioning is only available to the Department Head." />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Student Provisioning"
        description="Provision individual student accounts or bulk import student cohorts."
      />

      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search students..."
        actions={
          <>
            <Button
              type="button"
              onClick={() => setImportOpen(true)}
              className="h-10 rounded-none bg-[#3A5578] px-4 text-white hover:bg-[#2D4565] cursor-pointer"
            >
              <Upload className="size-4" />
              <span>Import</span>
            </Button>

            <Button
              type="button"
              onClick={() => setNewOpen(true)}
              className="h-10 rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8] cursor-pointer"
            >
              <Plus className="size-4" />
              <span>New Student</span>
            </Button>
          </>
        }
      />

      <StudentProvisioningTable
        students={studentsQuery.data?.data ?? []}
        pagination={studentsQuery.data?.pagination}
        isLoading={studentsQuery.isLoading}
        error={studentsQuery.error}
        searchQuery={debouncedSearch}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
      />

      <NewStudentDialog open={newOpen} onOpenChange={setNewOpen} />
      <BulkImportDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}
