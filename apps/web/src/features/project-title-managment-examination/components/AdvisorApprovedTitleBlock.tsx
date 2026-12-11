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
      <p className="text-xs text-[#64748B]">Loading approved title...</p>
    );
  }

  if (!data?.approvedTitle) {
    return (
      <p className="text-xs text-[#64748B]">
        Approved Title: Not approved yet
      </p>
    );
  }

  return (
    <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
      <div>
        <span className="text-xs font-medium text-[#64748B]">
          Approved Project Title
        </span>
        <p className="text-sm font-semibold text-[#0F172A]">
          {data.approvedTitle.title}
        </p>
      </div>
      <TitlePdfActions
        titleId={data.approvedTitle.id}
        fileName={data.approvedTitle.fileName}
        fileSizeBytes={data.approvedTitle.fileSizeBytes}
        hasFile={data.approvedTitle.hasFile}
      />
    </div>
  );
}
