"use client";

import { ComingSoonCard, DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { useGroupWorkspace } from "../hooks";
import type { DocumentType } from "../types";
import { DocumentUploadCard } from "./DocumentUploadCard";
import { RepositoryCard } from "./RepositoryCard";

const DOCUMENT_TYPES: DocumentType[] = ["SRS"];

interface AdvisorWorkspaceViewProps {
  groupId: string;
}

export function AdvisorWorkspaceView({ groupId }: AdvisorWorkspaceViewProps) {
  const { data: workspace, isLoading, error } = useGroupWorkspace(groupId);

  if (isLoading) return <DashboardSkeleton />;
  if (error) return <ErrorAlert error={error} title="Unable to load workspace" />;
  if (!workspace) return <ComingSoonCard title="Workspace Unavailable" description="Workspace data could not be loaded for this group." />;

  return (
    <div className="space-y-6">
      <div className="border border-[#E2E8F0] bg-white p-4">
        <h1 className="text-xl font-semibold text-[#3A5578]">Group Workspace</h1>
        <p className="mt-1 text-sm text-[#64748B]">{workspace.groupName} &middot; Documents &amp; Repository (Read-Only)</p>
      </div>
      <div className="space-y-4">
        {DOCUMENT_TYPES.map((type) => {
          const doc = workspace.documents.find((d) => d.type === type) ?? null;
          return <DocumentUploadCard key={type} groupId={workspace.groupId} type={type} document={doc} canUpload={false} />;
        })}
      </div>
      <RepositoryCard groupId={workspace.groupId} repository={workspace.repositoryReference} canRegister={false} />
    </div>
  );
}
