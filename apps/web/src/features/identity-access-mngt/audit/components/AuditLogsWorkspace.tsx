"use client";

import { useState } from "react";
import { Activity, Download, Layers, RotateCcw, Shield } from "lucide-react";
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
import {
  useExportAuditLogs,
  useInfiniteAuditLogs,
} from "../hooks/useAuditLogs";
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

const CATEGORY_TABS: readonly {
  key: AuditCategory;
  label: string;
  icon: typeof Layers;
}[] = [
  { key: "ALL", label: "All", icon: Layers },
  { key: "SECURITY", label: "Security", icon: Shield },
  { key: "WORKFLOW", label: "Workflow", icon: Activity },
];

export function AuditLogsWorkspace() {
  const user = useAuthStore((s) => s.user);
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

  const filters = {
    limit: 10,
    category,
    sortBy,
    sortOrder,
    ...(entityType !== "ALL" ? { entityType } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };

  const logsQuery = useInfiniteAuditLogs(filters, isAuthorized);
  const exportMutation = useExportAuditLogs();

  if (!user) return <DashboardSkeleton />;

  if (!isAuthorized) {
    return (
      <AccessRestrictedState description="System audit logs are only accessible to Super Admin and Department Head accounts." />
    );
  }

  const logs = logsQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const totalCount = logsQuery.data?.pages[0]?.pagination.total ?? logs.length;

  const hasFilters = Boolean(
    search || entityType !== "ALL" || category !== "ALL" || from || to,
  );

  const resetFilters = () => {
    setSearch("");
    setEntityType("ALL");
    setCategory("ALL");
    setFrom("");
    setTo("");
  };

  const handleSort = (field: string) => {
    const typedField = field as "createdAt" | "action" | "entityType";
    if (sortBy === typedField) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(typedField);
      setSortOrder("desc");
    }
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
            onClick={() => exportMutation.mutate(filters)}
            className="h-10 border-[#E2E8F0] text-[#3A5578] hover:bg-[#F2F2F2]"
          >
            <Download className="size-4" />
            <span>Export CSV</span>
          </LoadingButton>
        }
      />

      {isSuperAdmin ? (
        <div className="flex flex-wrap items-center gap-1.5" role="tablist">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.key;
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#48B5E8] bg-[#48B5E8] text-white"
                    : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#48B5E8] hover:text-[#0F172A]"
                }`}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <TableToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search actor, target, or IP..."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <FilterMenu
              value={entityType}
              onValueChange={setEntityType}
              options={MODULE_OPTIONS}
              label="Module"
              ariaLabel="Filter by module"
              searchPlaceholder="Search modules..."
            />
            <DatePicker
              value={from}
              maxDate={to || undefined}
              onChange={setFrom}
              placeholder="From date"
              className="w-36"
            />
            <DatePicker
              value={to}
              minDate={from || undefined}
              onChange={setTo}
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
        logs={logs}
        totalCount={totalCount}
        isLoading={logsQuery.isLoading}
        hasNextPage={Boolean(logsQuery.hasNextPage)}
        isFetchingNextPage={logsQuery.isFetchingNextPage}
        onLoadMore={() => void logsQuery.fetchNextPage()}
        error={logsQuery.error}
        searchQuery={debouncedSearch}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        onInspect={setSelectedLog}
      />

      <AuditLogBottomSheet
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
      />
    </div>
  );
}
