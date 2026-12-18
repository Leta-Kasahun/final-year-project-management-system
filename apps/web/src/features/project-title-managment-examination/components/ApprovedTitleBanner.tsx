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
    <Card className="rounded-none border-success bg-success/10 shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="size-5 text-text-success" />
          <CardTitle className="text-base font-semibold text-text-primary">
            Approved Project Title
          </CardTitle>
        </div>
        <TitleStatusBadge kind="title" status="APPROVED" />
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">{title.title}</h3>
          <p className="mt-1 text-sm text-text-body">{title.description}</p>
        </div>

        <TitlePdfActions
          titleId={title.id}
          fileName={title.fileName}
          fileSizeBytes={title.fileSizeBytes}
          hasFile={title.hasFile}
        />

        {decision ? (
          <div className="border-t border-success/30 pt-2 text-xs text-text-body">
            <span>
              Approved by {decision.decidedBy.firstName}{" "}
              {decision.decidedBy.lastName} on{" "}
              {formatDisplayDate(decision.decidedAt)}
            </span>
            {decision.feedback ? (
              <p className="mt-1 text-text-primary">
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
