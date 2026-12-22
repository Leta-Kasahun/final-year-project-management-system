"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { USER_ROLES } from "@/constants";
import {
  AccessRestrictedState,
  DashboardSkeleton,
  ErrorAlert,
  LoadingButton,
  PageHeader,
  SideDrawer,
  TableToolbar,
} from "@/shared/components";
import { notify, triggerBlobDownload } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import {
  useDeleteDraftDocument,
  useMyWorkspace,
  useSubmitDraftDocument,
} from "../hooks";
import { workspaceService } from "../services";
import type { DocumentVersionItem, ProjectDocumentItem } from "../types";
import { DocumentUploadForm } from "./DocumentUploadForm";
import { RepositoryCard } from "./RepositoryCard";
import { StudentDocumentTable } from "./StudentDocumentTable";
import { WorkspaceDetailDrawer } from "./WorkspaceDetailDrawer";
import { WorkspacePdfViewerDialog } from "./WorkspacePdfViewerDialog";

type UploadModalMode = "create" | "replace" | "version" | null;

export function StudentWorkspaceView() {
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState("");
  const [uploadModalMode, setUploadModalMode] = useState<UploadModalMode>(null);
  const [historyGroupId, setHistoryGroupId] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] =
    useState<DocumentVersionItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectDocumentItem | null>(
    null,
  );

  const isStudent = user?.role === USER_ROLES.STUDENT;
  const workspaceQuery = useMyWorkspace(isStudent);
  const submitDraft = useSubmitDraftDocument();
  const deleteDraft = useDeleteDraftDocument();

  if (!user) return <DashboardSkeleton />;

  if (!isStudent) {
    return (
      <AccessRestrictedState description="Project workspace is only available to students." />
    );
  }

  if (workspaceQuery.isLoading) return <DashboardSkeleton />;

  if (workspaceQuery.error) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Project Workspace"
          description="Submit your group's SRS document and register your project repository."
        />
        <ErrorAlert
          error={workspaceQuery.error}
          title="Unable to load workspace"
        />
      </div>
    );
  }

  const workspace = workspaceQuery.data;
  if (!workspace) return <DashboardSkeleton />;

  const srsDoc = workspace.documents.find((d) => d.type === "SRS") ?? null;
  const query = search.trim().toLowerCase();
  const filteredDocs = query
    ? workspace.documents.filter((d) =>
        (d.currentVersion?.fileName ?? "srs")
          .toLowerCase()
          .includes(query),
      )
    : workspace.documents;

  const handleDownloadPdf = async (doc: ProjectDocumentItem) => {
    if (!doc.currentVersion) return;
    try {
      const blob = await workspaceService.fetchVersionFileBlob(
        doc.currentVersion.id,
        true,
      );
      triggerBlobDownload(blob, doc.currentVersion.fileName);
    } catch (error) {
      notify.error(error);
    }
  };

  const handleSubmitDraft = async (doc: ProjectDocumentItem) => {
    try {
      await submitDraft.mutateAsync({
        groupId: workspace.groupId,
        type: doc.type,
      });
      notify.success("SRS document submitted for review.");
    } catch {
      // Handled by hook onError
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDraft.mutateAsync({
        groupId: workspace.groupId,
        type: deleteTarget.type,
      });
      setDeleteTarget(null);
      notify.success("Draft SRS deleted.");
    } catch {
      // Handled by hook onError
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Project Workspace"
        description={`${workspace.groupName} — Submit SRS documents and register your project repository.`}
      />

      {!workspace.hasApprovedProposal && workspace.lockReason ? (
        <ErrorAlert
          error={workspace.lockReason}
          title="Approved Proposal Required"
        />
      ) : null}

      <TableToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search documents..."
        actions={
          workspace.canUpload && !srsDoc ? (
            <Button
              type="button"
              onClick={() => setUploadModalMode("create")}
              className="h-10 rounded-none bg-[#3A5578] px-4 text-white hover:bg-[#2D4565] cursor-pointer"
            >
              <Upload className="size-4" />
              <span>Upload SRS</span>
            </Button>
          ) : null
        }
      />

      <StudentDocumentTable
        documents={filteredDocs}
        isLeader={workspace.isLeader}
        canUpload={workspace.canUpload}
        searchQuery={search}
        onPreviewPdf={(doc) => setPreviewVersion(doc.currentVersion)}
        onDownloadPdf={(doc) => void handleDownloadPdf(doc)}
        onOpenHistory={() => setHistoryGroupId(workspace.groupId)}
        onSubmitDraft={(doc) => void handleSubmitDraft(doc)}
        onReplaceDraft={() => setUploadModalMode("replace")}
        onUploadVersion={() => setUploadModalMode("version")}
        onDeleteDraft={setDeleteTarget}
      />

      <RepositoryCard
        groupId={workspace.groupId}
        repository={workspace.repositoryReference}
        canRegister={workspace.canUpload}
      />

      <SideDrawer
        open={Boolean(uploadModalMode)}
        onClose={() => setUploadModalMode(null)}
        size="md"
        title={
          uploadModalMode === "replace"
            ? "Replace Draft SRS PDF"
            : uploadModalMode === "version"
              ? "Upload New SRS Version"
              : "Upload SRS Document"
        }
        subtitle="Upload your Software Requirements Specification (SRS) PDF."
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setUploadModalMode(null)}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {uploadModalMode ? (
          <DocumentUploadForm
            mode={uploadModalMode}
            groupId={workspace.groupId}
            type="SRS"
            onSuccess={() => setUploadModalMode(null)}
          />
        ) : null}
      </SideDrawer>

      <WorkspaceDetailDrawer
        groupId={historyGroupId}
        onClose={() => setHistoryGroupId(null)}
      />

      <WorkspacePdfViewerDialog
        version={previewVersion}
        onClose={() => setPreviewVersion(null)}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="w-[95vw] rounded-none border-[#E2E8F0] bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-[#0F172A]">
              Delete Draft SRS
            </DialogTitle>
            <DialogDescription className="text-sm text-[#64748B]">
              Delete this draft SRS document? You can upload a new one afterward.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="h-9 rounded-none border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
            >
              Cancel
            </Button>
            <LoadingButton
              type="button"
              isLoading={deleteDraft.isPending}
              onClick={() => void handleConfirmDelete()}
              className="h-9 rounded-none bg-[#DC2626] px-4 text-white hover:bg-[#B91C1C] cursor-pointer"
            >
              Delete
            </LoadingButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
