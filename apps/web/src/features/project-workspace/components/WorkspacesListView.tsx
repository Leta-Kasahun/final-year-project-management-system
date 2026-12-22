"use client";

import { useState } from "react";
import { useDebounce } from "@/hooks";
import { FilterMenu, PageHeader, TableToolbar } from "@/shared/components";
import { notify, triggerBlobDownload } from "@/shared/utils";
import { useWorkspaces } from "../hooks";
import { workspaceService } from "../services";
import type { ListWorkspacesQuery, WorkspaceListItem } from "../types";
import { WorkspaceDetailDrawer } from "./WorkspaceDetailDrawer";
import { WorkspacePdfViewerDialog } from "./WorkspacePdfViewerDialog";
import { WorkspacesTable } from "./WorkspacesTable";

const ALL_VALUE = "ALL";

const SRS_STATUS_OPTIONS = [
  { label: "All Statuses", value: ALL_VALUE },
  { label: "Not Submitted", value: "NONE" },
  { label: "Pending Review", value: "SUBMITTED" },
  { label: "Revision Requested", value: "REVISION_REQUESTED" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "UNDER_REVIEW" },
];

const REPO_STATUS_OPTIONS = [
  { label: "All Repositories", value: ALL_VALUE },
  { label: "Linked", value: "REGISTERED" },
  { label: "Not Linked", value: "NOT_REGISTERED" },
];

interface WorkspacesListViewProps {
  title: string;
  description?: string;
  canReview?: boolean;
}

export function WorkspacesListView({
  title,
  description = "Inspect group SRS submissions, review history, and linked GitHub repositories.",
  canReview = true,
}: WorkspacesListViewProps) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [srsFilter, setSrsFilter] = useState<string>(ALL_VALUE);
  const [repoFilter, setRepoFilter] = useState<string>(ALL_VALUE);
  const [sortBy, setSortBy] = useState<"name" | "submittedAt">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<WorkspaceListItem | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    srsFilter !== ALL_VALUE ||
    repoFilter !== ALL_VALUE;

  const query: ListWorkspacesQuery = {
    page,
    limit,
    sortBy,
    sortOrder,
    ...(srsFilter !== ALL_VALUE
      ? { srsStatus: srsFilter as NonNullable<ListWorkspacesQuery["srsStatus"]> }
      : {}),
    ...(repoFilter !== ALL_VALUE
      ? {
          repoStatus: repoFilter as NonNullable<
            ListWorkspacesQuery["repoStatus"]
          >,
        }
      : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  };

  const workspacesQuery = useWorkspaces(query);

  const handleSort = (field: string) => {
    const validField = field as "name" | "submittedAt";
    if (sortBy === validField) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(validField);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setSrsFilter(ALL_VALUE);
    setRepoFilter(ALL_VALUE);
    setPage(1);
  };

  const handleDownloadPdf = async (item: WorkspaceListItem) => {
    if (!item.currentVersionId || !item.currentFileName) return;
    try {
      const blob = await workspaceService.fetchVersionFileBlob(
        item.currentVersionId,
        true,
      );
      triggerBlobDownload(blob, item.currentFileName);
    } catch (error) {
      notify.error(error);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title={title} description={description} />

      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search groups or project titles..."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <FilterMenu
              value={srsFilter}
              onValueChange={(val) => {
                setSrsFilter(val);
                setPage(1);
              }}
              options={SRS_STATUS_OPTIONS}
              label="SRS"
              ariaLabel="Filter by SRS status"
              searchPlaceholder="Filter SRS status..."
            />
            <FilterMenu
              value={repoFilter}
              onValueChange={(val) => {
                setRepoFilter(val);
                setPage(1);
              }}
              options={REPO_STATUS_OPTIONS}
              label="Repo"
              ariaLabel="Filter by repository link"
              searchPlaceholder="Filter repository..."
            />
          </div>
        }
      />

      <WorkspacesTable
        items={workspacesQuery.data?.data ?? []}
        pagination={workspacesQuery.data?.pagination}
        isLoading={workspacesQuery.isLoading}
        error={workspacesQuery.error}
        searchQuery={debouncedSearch}
        hasActiveFilters={hasActiveFilters}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        onResetFilters={resetFilters}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        onInspect={(item) => setActiveGroupId(item.groupId)}
        onPreviewPdf={(item) => setPreviewItem(item)}
        onDownloadPdf={(item) => void handleDownloadPdf(item)}
      />

      <WorkspaceDetailDrawer
        groupId={activeGroupId}
        canReview={canReview}
        onClose={() => setActiveGroupId(null)}
      />

      <WorkspacePdfViewerDialog
        version={
          previewItem?.currentVersionId
            ? {
                id: previewItem.currentVersionId,
                versionNumber: previewItem.srsVersionCount,
                fileName: previewItem.currentFileName ?? "srs-document.pdf",
              }
            : null
        }
        onClose={() => setPreviewItem(null)}
      />
    </div>
  );
}
