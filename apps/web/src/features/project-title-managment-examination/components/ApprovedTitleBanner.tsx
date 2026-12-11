"use client";

import { CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDisplayDate } from "@/shared/utils";
import type { ProjectTitleItem, TitleDecisionItem } from "../types";
import { TitlePdfActions } from "./TitlePdfActions";
import { TitleStatusBadge } from "./TitleStatusBadge";

interface ApprovedTitleBannerProps {
  title: ProjectTitleItem;
  decision?: TitleDecisionItem | null;
}

export function ApprovedTitleBanner({
  title,
  decision,
}: ApprovedTitleBannerProps) {
  return (
    <Card className="rounded-none border-[#10B981] bg-[#ECFDF5]/60 shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="size-5 text-[#059669]" />
          <CardTitle className="text-base font-semibold text-[#0F172A]">
            Approved Project Title
          </CardTitle>
        </div>
        <TitleStatusBadge kind="title" status="APPROVED" />
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <h3 className="text-lg font-semibold text-[#0F172A]">{title.title}</h3>
          <p className="mt-1 text-sm text-[#334155]">{title.description}</p>
        </div>

        <TitlePdfActions
          titleId={title.id}
          fileName={title.fileName}
          fileSizeBytes={title.fileSizeBytes}
          hasFile={title.hasFile}
        />

        {decision ? (
          <div className="border-t border-[#10B981]/30 pt-2 text-xs text-[#334155]">
            <span>
              Approved by {decision.decidedBy.firstName}{" "}
              {decision.decidedBy.lastName} on{" "}
              {formatDisplayDate(decision.decidedAt)}
            </span>
            {decision.feedback ? (
              <p className="mt-1 text-[#0F172A]">
                <span className="font-medium">Committee note: </span>
                {decision.feedback}
              </p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
