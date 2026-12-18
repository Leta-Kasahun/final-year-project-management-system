"use client";

import {
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  MoreVertical,
} from "lucide-react";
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
import {
  ErrorAlert,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
} from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";
import { formatDisplayDate } from "@/shared/utils";
import type { WorkspaceListItem } from "../types";
import { DocumentStatusBadge } from "./DocumentStatusBadge";

interface WorkspacesTableProps {
  items: readonly WorkspaceListItem[];
  pagination?: PaginationMetadata | undefined;
  isLoading: boolean;
  error: unknown;
  searchQuery: string;
  hasActiveFilters: boolean;
  sortBy: string;
  sortOrder: "asc" | "desc";
  onSort: (field: string) => void;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
  onInspect: (item: WorkspaceListItem) => void;
  onPreviewPdf: (item: WorkspaceListItem) => void;
  onDownloadPdf: (item: WorkspaceListItem) => void;
}

export function WorkspacesTable({
  items,
  pagination,
  isLoading,
  error,
  searchQuery,
  hasActiveFilters,
  sortBy,
  sortOrder,
  onSort,
  onResetFilters,
  onPageChange,
  onInspect,
  onPreviewPdf,
  onDownloadPdf,
}: WorkspacesTableProps) {
  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorAlert error={error} title="Unable to load workspaces" />;

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <SortableTableHead
              label="Group"
              field="name"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-[#0F172A]">
              Project Title
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              SRS Status
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Versions
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Repository
            </TableHead>
            <SortableTableHead
              label="Updated"
              field="submittedAt"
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
          {items.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="py-10 text-center text-sm text-[#64748B]"
              >
                {hasActiveFilters ? (
                  <div className="space-y-2">
                    <p>No group workspaces match your current filters.</p>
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
                  "No group workspaces found."
                )}
              </TableCell>
            </TableRow>
          ) : (
            items.map((item) => (
              <TableRow
                key={item.groupId}
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell className="font-medium text-[#0F172A]">
                  <SearchHighlight text={item.groupName} query={searchQuery} />
                </TableCell>
                <TableCell className="max-w-xs text-[#334155]">
                  <SearchHighlight
                    text={item.approvedTitle ?? "—"}
                    query={searchQuery}
                  />
                </TableCell>
                <TableCell>
                  {item.srsStatus ? (
                    <DocumentStatusBadge status={item.srsStatus} />
                  ) : (
                    <span className="text-xs text-[#64748B]">
                      Not Submitted
                    </span>
                  )}
                </TableCell>
                <TableCell className="font-mono text-sm text-[#334155]">
                  {item.srsVersionCount > 0
                    ? `${item.srsVersionCount} v`
                    : "—"}
                </TableCell>
                <TableCell>
                  {item.hasRepository ? (
                    <span className="border border-[#10B981] bg-[#10B981]/10 px-2 py-0.5 text-xs font-medium text-[#10B981]">
                      Linked
                    </span>
                  ) : (
                    <span className="text-xs text-[#64748B]">Not Linked</span>
                  )}
                </TableCell>
                <TableCell className="text-sm text-[#64748B]">
                  {formatDisplayDate(item.srsSubmittedAt) || "—"}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          aria-label={`Actions for ${item.groupName}`}
                          className="inline-flex size-8 items-center justify-center text-[#334155] hover:bg-[#EAF7FE] hover:text-[#0F172A] cursor-pointer"
                        >
                          <MoreVertical className="size-4" />
                        </button>
                      }
                    />
                    <DropdownMenuContent
                      align="end"
                      className="w-44 rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
                    >
                      <DropdownMenuItem
                        onClick={() => onInspect(item)}
                        className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                      >
                        <ClipboardCheck className="size-4 text-[#3A5578]" />
                        <span>{item.srsStatus ? "Review" : "View"}</span>
                      </DropdownMenuItem>

                      {item.currentVersionId ? (
                        <>
                          <DropdownMenuSeparator className="my-1 bg-[#E2E8F0]" />
                          <DropdownMenuItem
                            onClick={() => onPreviewPdf(item)}
                            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                          >
                            <FileText className="size-4 text-[#3A5578]" />
                            <span>View PDF</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onDownloadPdf(item)}
                            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                          >
                            <Download className="size-4 text-[#3A5578]" />
                            <span>Download PDF</span>
                          </DropdownMenuItem>
                        </>
                      ) : null}

                      {item.repositoryUrl ? (
                        <>
                          <DropdownMenuSeparator className="my-1 bg-[#E2E8F0]" />
                          <DropdownMenuItem
                            onClick={() =>
                              window.open(
                                item.repositoryUrl!,
                                "_blank",
                                "noopener,noreferrer",
                              )
                            }
                            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                          >
                            <ExternalLink className="size-4 text-[#3A5578]" />
                            <span>GitHub Repo</span>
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
