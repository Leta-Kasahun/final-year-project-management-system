"use client";

import { useApprovedGroupTitle } from "../hooks";
import { TitlePdfActions } from "./TitlePdfActions";

interface AdvisorApprovedTitleBlockProps {
  groupId: string;
}

export function AdvisorApprovedTitleBlock({
  groupId,
}: AdvisorApprovedTitleBlockProps) {
  const { data, isLoading } = useApprovedGroupTitle(groupId);

  if (isLoading) {
    return (
      <div className="border-t border-border-default pt-3 text-xs text-text-secondary">
        Loading approved title...
      </div>
    );
  }

  if (!data?.approvedTitle) {
    return (
      <div className="flex items-center justify-between border-t border-border-default pt-3 text-xs text-text-secondary">
        <span className="font-medium text-text-primary">Approved Title</span>
        <span>Not approved yet</span>
      </div>
    );
  }

  return (
    <div className="space-y-2 border-t border-border-default pt-3">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
          Approved Project Title
        </span>
        <p className="mt-0.5 text-sm font-semibold text-text-primary">
          {data.approvedTitle.title}
        </p>
      </div>
      <TitlePdfActions
        titleId={data.approvedTitle.id}
        fileName={data.approvedTitle.fileName}
        hasFile={data.approvedTitle.hasFile}
      />
    </div>
  );
}
