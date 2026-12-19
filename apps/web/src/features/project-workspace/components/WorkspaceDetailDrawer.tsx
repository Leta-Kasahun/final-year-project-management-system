"use client";

import { useState } from "react";
import { Download, ExternalLink, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardSkeleton, ErrorAlert, SideDrawer } from "@/shared/components";
import { formatDisplayDate, notify, triggerBlobDownload } from "@/shared/utils";
import { useDocumentHistory, useGroupWorkspace } from "../hooks";
import { workspaceService } from "../services";
import type { DocumentVersionItem } from "../types";
import { DocumentReviewForm } from "./DocumentReviewForm";
import { DocumentStatusBadge } from "./DocumentStatusBadge";
import { WorkspacePdfViewerDialog } from "./WorkspacePdfViewerDialog";

const ACTION_CONFIG: Record<string, { label: string; dotClass: string }> = {
  DOCUMENT_DRAFT_SAVED: { label: "Draft saved", dotClass: "bg-[#3A5578]" },
  DOCUMENT_FILE_UPDATED: { label: "Draft PDF replaced", dotClass: "bg-[#48B5E8]" },
  DOCUMENT_SUBMITTED: { label: "Submitted for review", dotClass: "bg-[#48B5E8]" },
  DOCUMENT_DRAFT_DELETED: { label: "Draft deleted", dotClass: "bg-[#DC2626]" },
  DOCUMENT_VERSION_UPLOADED: {
    label: "SRS version uploaded",
    dotClass: "bg-[#48B5E8]",
  },
  DOCUMENT_STATUS_UPDATED: {
    label: "Review submitted",
    dotClass: "bg-[#10B981]",
  },
  REPOSITORY_REGISTERED: {
    label: "Repository linked",
    dotClass: "bg-[#3A5578]",
  },
  REPOSITORY_UPDATED: {
    label: "Repository link updated",
    dotClass: "bg-[#48B5E8]",
  },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface WorkspaceDetailDrawerProps {
  groupId: string | null;
  canReview?: boolean;
  onClose: () => void;
}

export function WorkspaceDetailDrawer({
  groupId,
  canReview = false,
  onClose,
}: WorkspaceDetailDrawerProps) {
  const [previewVersion, setPreviewVersion] =
    useState<DocumentVersionItem | null>(null);

  const workspaceQuery = useGroupWorkspace(groupId);
  const historyQuery = useDocumentHistory(groupId, "SRS", Boolean(groupId));

  const workspace = workspaceQuery.data;
  const srsDoc = workspace?.documents.find((d) => d.type === "SRS") ?? null;
  const versions = srsDoc?.versions ?? [];
  const history = historyQuery.data ?? [];

  const handleDownload = async (version: DocumentVersionItem) => {
    try {
      const blob = await workspaceService.fetchVersionFileBlob(version.id, true);
      triggerBlobDownload(blob, version.fileName);
    } catch (error) {
      notify.error(error);
    }
  };

  return (
    <>
      <SideDrawer
        open={Boolean(groupId)}
        onClose={onClose}
        title={workspace?.groupName ?? "Project Workspace"}
        subtitle={workspace?.academicCycleName}
        badge={srsDoc ? <DocumentStatusBadge status={srsDoc.status} /> : null}
      >
        {!groupId ? null : workspaceQuery.isLoading ? (
          <DashboardSkeleton />
        ) : workspaceQuery.error ? (
          <ErrorAlert
            error={workspaceQuery.error}
            title="Unable to load workspace"
          />
        ) : workspace ? (
          <div className="space-y-4">
            {workspace.repositoryReference ? (
              <div className="border border-[#E2E8F0] bg-white p-3.5">
                <p className="text-xs font-medium text-[#64748B]">
                  GitHub Repository
                </p>
                <a
                  href={workspace.repositoryReference.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-[#48B5E8] hover:text-[#279FD8] hover:underline"
                >
                  <ExternalLink className="size-3.5 shrink-0" />
                  <span className="truncate">
                    {workspace.repositoryReference.url}
                  </span>
                </a>
              </div>
            ) : null}

            {canReview && srsDoc && srsDoc.status !== "DRAFT" ? (
              <DocumentReviewForm
                groupId={workspace.groupId}
                type="SRS"
                versionNumber={srsDoc.currentVersion?.versionNumber}
                onSuccess={onClose}
              />
            ) : null}

            <div className="border border-[#E2E8F0] bg-white">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#EAF0F6] px-4 py-2.5">
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  SRS Versions
                </h3>
                <span className="font-mono text-xs text-[#64748B]">
                  {versions.length}
                </span>
              </div>
              {versions.length === 0 ? (
                <p className="p-4 text-sm text-[#64748B]">
                  No SRS versions submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      className="space-y-2.5 p-3.5 transition-colors hover:bg-[#F0F9FF]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <span className="shrink-0 border border-[#E2E8F0] bg-[#F2F2F2] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                            v{v.versionNumber}
                          </span>
                          <span className="truncate text-sm font-medium text-[#0F172A]">
                            {v.fileName}
                          </span>
                        </div>
                      </div>

                      {v.note ? (
                        <p className="text-xs text-[#334155]">{v.note}</p>
                      ) : null}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-[#64748B]">
                          {v.uploadedBy.firstName} {v.uploadedBy.lastName} ·{" "}
                          {formatFileSize(v.fileSizeBytes)} ·{" "}
                          {formatDisplayDate(v.uploadedAt)}
                        </p>
                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setPreviewVersion(v)}
                            className="h-8 rounded-none bg-[#48B5E8] px-2.5 text-xs text-white hover:bg-[#279FD8] cursor-pointer"
                          >
                            <Eye className="size-3.5" />
                            <span>View PDF</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void handleDownload(v)}
                            className="h-8 rounded-none border-[#E2E8F0] bg-white px-2.5 text-xs text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
                          >
                            <Download className="size-3.5 text-[#3A5578]" />
                            <span>Download</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {history.length > 0 ? (
              <div className="border border-[#E2E8F0] bg-white">
                <div className="border-b border-[#E2E8F0] bg-[#EAF0F6] px-4 py-2.5">
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Timeline
                  </h3>
                </div>
                <div className="p-4">
                  <ol className="relative space-y-4 border-l-2 border-[#E2E8F0] pl-4">
                    {history.map((event) => {
                      const cfg = ACTION_CONFIG[event.action] ?? {
                        label: event.action,
                        dotClass: "bg-[#64748B]",
                      };
                      return (
                        <li key={event.id} className="relative space-y-1">
                          <span
                            className={`absolute top-1.5 -left-[21px] size-2.5 ${cfg.dotClass}`}
                          />
                          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-[#0F172A]">
                              <span className="font-medium">{cfg.label}</span>
                              {event.actor ? (
                                <span className="text-[#64748B]">
                                  {" "}
                                  · {event.actor.firstName}{" "}
                                  {event.actor.lastName}
                                </span>
                              ) : null}
                            </p>
                            <span className="text-xs text-[#64748B]">
                              {formatDisplayDate(event.createdAt)}
                            </span>
                          </div>
                          {event.comment ? (
                            <p className="border-l-2 border-[#48B5E8] bg-[#F0F9FF] px-2.5 py-1.5 text-xs text-[#334155]">
                              {event.comment}
                            </p>
                          ) : null}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </SideDrawer>

      <WorkspacePdfViewerDialog
        version={previewVersion}
        onClose={() => setPreviewVersion(null)}
      />
    </>
  );
}
