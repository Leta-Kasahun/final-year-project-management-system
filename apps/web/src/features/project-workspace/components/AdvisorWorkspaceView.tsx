"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ROUTES, USER_ROLES } from "@/constants";
import {
  ComingSoonCard,
  DashboardSkeleton,
  ErrorAlert,
} from "@/shared/components";
import { notify, triggerBlobDownload } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import { useGroupWorkspace } from "../hooks";
import { workspaceService } from "../services";
import type { DocumentVersionItem, ProjectDocumentItem } from "../types";
import { RepositoryCard } from "./RepositoryCard";
import { StudentDocumentTable } from "./StudentDocumentTable";
import { WorkspaceDetailDrawer } from "./WorkspaceDetailDrawer";
import { WorkspacePdfViewerDialog } from "./WorkspacePdfViewerDialog";
import { WorkspacesListView } from "./WorkspacesListView";

interface AdvisorWorkspaceViewProps {
  groupId?: string | null;
}

export function AdvisorWorkspaceView({ groupId }: AdvisorWorkspaceViewProps) {
  const user = useAuthStore((s) => s.user);
  const [drawerGroupId, setDrawerGroupId] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] =
    useState<DocumentVersionItem | null>(null);

  const isAllowed =
    user?.role === USER_ROLES.ADVISOR ||
    user?.role === USER_ROLES.DEPARTMENT_HEAD ||
    user?.role === USER_ROLES.SUPER_ADMIN;

  const workspaceQuery = useGroupWorkspace(
    groupId ?? null,
    Boolean(groupId) && isAllowed,
  );

  if (!user) return <DashboardSkeleton />;

  if (!isAllowed) {
    return (
      <ComingSoonCard
        title="Access Restricted"
        description="Group workspace review is limited to Advisors and Department Head."
      />
    );
  }

  if (!groupId) {
    return <WorkspacesListView title="Group Workspace" canReview />;
  }

  if (workspaceQuery.isLoading) return <DashboardSkeleton />;
  if (workspaceQuery.error) {
    return (
      <div className="space-y-4">
        <ErrorAlert
          error={workspaceQuery.error}
          title="Unable to load workspace"
        />
      </div>
    );
  }

  const workspace = workspaceQuery.data;
  if (!workspace) {
    return (
      <ComingSoonCard
        title="Workspace Unavailable"
        description="Workspace data could not be loaded for this group."
      />
    );
  }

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <Link
            href={ROUTES.WORKSPACE.ADVISOR}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3A5578] hover:text-[#279FD8]"
          >
            <ArrowLeft className="size-3.5" />
            <span>All Assigned Workspaces</span>
          </Link>
          <h1 className="text-h2">{workspace.groupName}</h1>
        </div>
        {workspace.academicCycleName ? (
          <span className="text-sm text-[#64748B]">
            {workspace.academicCycleName}
          </span>
        ) : null}
      </div>

      <StudentDocumentTable
        documents={workspace.documents}
        isLeader={false}
        canUpload={false}
        searchQuery=""
        onPreviewPdf={(doc) => setPreviewVersion(doc.currentVersion)}
        onDownloadPdf={(doc) => void handleDownloadPdf(doc)}
        onOpenHistory={() => setDrawerGroupId(workspace.groupId)}
        onSubmitDraft={() => undefined}
        onReplaceDraft={() => undefined}
        onUploadVersion={() => undefined}
        onDeleteDraft={() => undefined}
      />

      <RepositoryCard
        groupId={workspace.groupId}
        repository={workspace.repositoryReference}
        canRegister={false}
      />

      <WorkspaceDetailDrawer
        groupId={drawerGroupId}
        canReview
        onClose={() => setDrawerGroupId(null)}
      />

      <WorkspacePdfViewerDialog
        version={previewVersion}
        onClose={() => setPreviewVersion(null)}
      />
    </div>
  );
}
