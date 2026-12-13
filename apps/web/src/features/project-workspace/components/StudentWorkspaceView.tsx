"use client";

import { useAcademicGroups } from "@/features/academic-administration/hooks/use-academic";
import { ComingSoonCard, DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { useGroupWorkspace } from "../hooks";
import type { DocumentType } from "../types";
import { DocumentUploadCard } from "./DocumentUploadCard";
import { RepositoryCard } from "./RepositoryCard";

const DOCUMENT_TYPES: DocumentType[] = ["SRS"];

export function StudentWorkspaceView() {
  const groupsQuery = useAcademicGroups();
  const groups = groupsQuery.data ?? [];
  const studentGroup = groups.at(0) ?? null;
  const groupId = studentGroup?.id ?? null;
  const workspaceQuery = useGroupWorkspace(groupId);

  if (groupsQuery.isLoading || workspaceQuery.isLoading) return <DashboardSkeleton />;

  const error = groupsQuery.error ?? workspaceQuery.error;
  if (error) return <ErrorAlert error={error} title="Unable to load workspace" />;

  if (!studentGroup) {
    return <ComingSoonCard title="No Active Project Group" description="You must be assigned to an active project group before accessing the workspace." />;
  }

  const workspace = workspaceQuery.data;
  if (!workspace) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      <div className="border border-[#E2E8F0] bg-white p-4">
        <h1 className="text-xl font-semibold text-[#3A5578]">Project Workspace</h1>
        <p className="mt-1 text-sm text-[#64748B]">{workspace.groupName} &middot; Documents &amp; Repository</p>
      </div>
      <div className="space-y-4">
        {DOCUMENT_TYPES.map((type) => {
          const doc = workspace.documents.find((d) => d.type === type) ?? null;
          return <DocumentUploadCard key={type} groupId={workspace.groupId} type={type} document={doc} canUpload={workspace.canUpload} />;
        })}
      </div>
      <RepositoryCard groupId={workspace.groupId} repository={workspace.repositoryReference} canRegister={workspace.isLeader} />
    </div>
  );
}
