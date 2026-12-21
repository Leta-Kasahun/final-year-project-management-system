"use client";

import { useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { USER_ROLES } from "@/constants";
import { useDebounce } from "@/hooks";
import {
  AccessRestrictedState,
  DashboardSkeleton,
  DatePicker,
  FilterMenu,
  LoadingButton,
  PageHeader,
  TableToolbar,
} from "@/shared/components";
import { useAuthStore } from "@/stores";
import { useAuditLogs, useExportAuditLogs } from "../hooks/useAuditLogs";
import type { AuditCategory, AuditLogItem } from "../types/audit.types";
import { AuditLogBottomSheet } from "./AuditLogBottomSheet";
import { AuditLogsTable } from "./AuditLogsTable";

const MODULE_OPTIONS = [
  { label: "All Modules", value: "ALL" },
  { label: "User Account", value: "User" },
  { label: "Session", value: "RefreshToken" },
  { label: "Title Round", value: "TitleSubmissionRound" },
  { label: "Title Decision", value: "TitleDecision" },
  { label: "Proposal", value: "Proposal" },
  { label: "Proposal Review", value: "ProposalReview" },
  { label: "Workspace Document", value: "ProjectDocument" },
  { label: "Repository Link", value: "RepositoryReference" },
  { label: "Task", value: "Task" },
  { label: "Weekly Report", value: "WeeklyReport" },
  { label: "Defense Record", value: "DefenseRecord" },
  { label: "Final Result", value: "FinalResult" },
  { label: "Appeal", value: "Appeal" },
] as const;

const CATEGORY_OPTIONS = [
  { label: "All Events", value: "ALL" },
  { label: "Security & Auth", value: "SECURITY" },
  { label: "Workflow & Grading", value: "WORKFLOW" },
] as const;

export function AuditLogsWorkspace() {
  const user = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [entityType, setEntityType] = useState("ALL");
  const [category, setCategory] = useState<AuditCategory>("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "action" | "entityType">(
    "createdAt",
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const isAuthorized = Boolean(
    user &&
      (user.role === USER_ROLES.SUPER_ADMIN ||
        user.role === USER_ROLES.DEPARTMENT_HEAD),
  );
  const isSuperAdmin = user?.role === USER_ROLES.SUPER_ADMIN;

  const queryParams = {
    page,
    limit: 20,
    category,
    sortBy,
    sortOrder,
    ...(entityType !== "ALL" ? { entityType } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };

  const logsQuery = useAuditLogs(queryParams, isAuthorized);
  const exportMutation = useExportAuditLogs();

  if (!user) return <DashboardSkeleton />;

  if (!isAuthorized) {
    return (
      <AccessRestrictedState description="System audit logs are only accessible to Super Admin and Department Head accounts." />
    );
  }

  const hasFilters = Boolean(
    search || entityType !== "ALL" || category !== "ALL" || from || to,
  );

  const resetFilters = () => {
    setSearch("");
    setEntityType("ALL");
    setCategory("ALL");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const handleSort = (field: string) => {
    const typedField = field as "createdAt" | "action" | "entityType";
    if (sortBy === typedField) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(typedField);
      setSortOrder("desc");
    }
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="System Log"
        description="Review system activity, security events, and workflow audit trails."
        actions={
          <LoadingButton
            type="button"
            variant="outline"
            isLoading={exportMutation.isPending}
            loadingText="Exporting..."
            onClick={() => exportMutation.mutate(queryParams)}
            className="h-10 border-[#E2E8F0] text-[#3A5578] hover:bg-[#F2F2F2]"
          >
            <Download className="size-4" />
            <span>Export CSV</span>
          </LoadingButton>
        }
      />

      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search actor, target ID, or IP..."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <FilterMenu
              value={entityType}
              onValueChange={(val) => {
                setEntityType(val);
                setPage(1);
              }}
              options={MODULE_OPTIONS}
              label="Module"
              ariaLabel="Filter by module"
              searchPlaceholder="Search modules..."
            />
            {isSuperAdmin ? (
              <FilterMenu
                value={category}
                onValueChange={(val) => {
                  setCategory(val as AuditCategory);
                  setPage(1);
                }}
                options={CATEGORY_OPTIONS}
                label="Scope"
                ariaLabel="Filter by event scope"
                searchPlaceholder="Filter scope..."
              />
            ) : null}
            <DatePicker
              value={from}
              maxDate={to || undefined}
              onChange={(val) => {
                setFrom(val);
                setPage(1);
              }}
              placeholder="From date"
              className="w-36"
            />
            <DatePicker
              value={to}
              minDate={from || undefined}
              onChange={(val) => {
                setTo(val);
                setPage(1);
              }}
              placeholder="To date"
              className="w-36"
            />
          </div>
        }
        actions={
          hasFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="text-xs text-[#64748B] hover:text-[#0F172A]"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset</span>
            </Button>
          ) : null
        }
      />

      <AuditLogsTable
        logs={logsQuery.data?.data ?? []}
        pagination={logsQuery.data?.pagination}
        isLoading={logsQuery.isLoading}
        error={logsQuery.error}
        searchQuery={debouncedSearch}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        onPageChange={setPage}
        onInspect={setSelectedLog}
      />

      <AuditLogBottomSheet
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
      />
    </div>
  );
}
