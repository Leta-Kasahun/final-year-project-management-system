"use client";

import { useState } from "react";
import { Download, ExternalLink, FileText, FolderGit2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { notify } from "@/shared/utils";
import { defenseService } from "../services";
import type { DefenseDetailItem } from "../types";

interface DefenseMaterialsPanelProps {
  defense: DefenseDetailItem;
}

async function openBlob(fetchBlob: () => Promise<Blob>, fileName: string, download: boolean) {
  try {
    const blob = await fetchBlob();
    const url = URL.createObjectURL(blob);
    if (download) {
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    notify.error(err);
  }
}

export function DefenseMaterialsPanel({ defense }: DefenseMaterialsPanelProps) {
  const { materials, advisor, members } = defense;
  const [busyFile, setBusyFile] = useState<"title" | "srs" | null>(null);

  const handleOpenBlob = async (
    kind: "title" | "srs",
    fetchBlob: () => Promise<Blob>,
    fileName: string,
    download: boolean,
  ) => {
    setBusyFile(kind);
    try {
      await openBlob(fetchBlob, fileName, download);
    } finally {
      setBusyFile(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div className="min-w-0 space-y-2 border border-border-default bg-bg-surface p-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">
          <FileText className="size-3.5 text-brand-primary" aria-hidden="true" />
          <span>Approved Project &amp; Documents</span>
        </div>

        <div className="space-y-2 text-sm">
          <div>
            <span className="text-xs text-text-secondary">Approved Title:</span>
            <p className="font-medium text-text-primary">
              {materials.approvedTitle?.title ?? "—"}
            </p>
            {materials.approvedTitle?.description ? (
              <p className="text-xs text-text-body">
                {materials.approvedTitle.description}
              </p>
            ) : null}
            {materials.approvedTitle?.hasFile ? (
              <div className="mt-1.5 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busyFile !== null}
                  onClick={() =>
                    void handleOpenBlob(
                      "title",
                      () =>
                        defenseService.fetchTitleFileBlob(
                          materials.approvedTitle!.id,
                          false,
                        ),
                      materials.approvedTitle!.fileName ?? "approved-title.pdf",
                      false,
                    )
                  }
                  className="h-7 cursor-pointer rounded-none border-border-default px-2 text-xs text-text-primary hover:bg-bg-hover"
                >
                  <ExternalLink className="size-3" aria-hidden="true" />
                  <span>{busyFile === "title" ? "Opening…" : "View Concept PDF"}</span>
                </Button>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-border-default pt-2 text-xs sm:grid-cols-2">
            <div>
              <span className="text-text-secondary">Proposal:</span>
              <p className="font-medium text-text-primary">
                {materials.proposal
                  ? `${materials.proposal.status} (v${materials.proposal.versionNumber ?? 1})`
                  : "Not submitted"}
              </p>
            </div>
            <div>
              <span className="text-text-secondary">SRS Document:</span>
              <p className="font-medium text-text-primary">
                {materials.srsDocument
                  ? `${materials.srsDocument.status} (v${materials.srsDocument.versionNumber ?? 1})`
                  : "Not submitted"}
              </p>
              {materials.srsDocument?.fileName ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busyFile !== null}
                  onClick={() =>
                    void handleOpenBlob(
                      "srs",
                      () => defenseService.fetchSrsFileBlob(defense.id, true),
                      materials.srsDocument!.fileName ?? "srs-document.pdf",
                      true,
                    )
                  }
                  className="mt-1 h-7 cursor-pointer rounded-none border-border-default px-2 text-xs text-text-primary hover:bg-bg-hover"
                >
                  <Download className="size-3" aria-hidden="true" />
                  <span>{busyFile === "srs" ? "Downloading…" : "Download SRS"}</span>
                </Button>
              ) : null}
            </div>
          </div>

          <div className="border-t border-border-default pt-2 text-xs">
            <div className="flex items-center gap-1.5 text-text-secondary">
              <FolderGit2 className="size-3.5" aria-hidden="true" />
              <span>GitHub Repository:</span>
            </div>
            {materials.repository ? (
              <a
                href={materials.repository.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-0.5 inline-flex max-w-full min-w-0 items-center gap-1 font-medium text-[#279FD8] hover:text-[#0F172A]"
              >
                <span className="truncate">{materials.repository.url}</span>
                <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <p className="text-text-body">Not registered</p>
            )}
          </div>
        </div>
      </div>

      <div className="min-w-0 space-y-2 border border-border-default bg-bg-surface p-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">
          <Users className="size-3.5 text-brand-primary" aria-hidden="true" />
          <span>Group Members &amp; Advisor</span>
        </div>

        <div className="text-xs">
          <span className="text-text-secondary">Advisor: </span>
          <span className="font-medium text-text-primary">
            {advisor
              ? `${advisor.firstName} ${advisor.lastName} (@${advisor.username})`
              : "Unassigned"}
          </span>
        </div>

        <ul className="divide-y divide-border-default border border-border-default text-xs">
          {members.map((member) => (
            <li
              key={member.studentProfileId}
              className="flex items-center justify-between px-2.5 py-1.5"
            >
              <div>
                <span className="font-medium text-text-primary">
                  {member.firstName} {member.lastName}
                </span>
                <span className="ml-2 text-text-secondary">
                  {member.studentId ?? member.username}
                </span>
              </div>
              {member.isLeader ? (
                <span className="border border-brand-primary bg-bg-active px-1.5 py-0.5 text-[10px] font-semibold uppercase text-brand-hover">
                  Leader
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
