"use client";

import { useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DrawerKeyValueList, DrawerSection } from "@/shared/components";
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
    <div className="divide-y divide-[#E2E8F0]">
      <DrawerSection title="Approved Project & Deliverables">
        <DrawerKeyValueList
          items={[
            {
              label: "Approved Title",
              value: (
                <div className="space-y-1">
                  <p className="font-medium text-[#0F172A]">
                    {materials.approvedTitle?.title ?? "—"}
                  </p>
                  {materials.approvedTitle?.description ? (
                    <p className="text-xs text-[#64748B]">
                      {materials.approvedTitle.description}
                    </p>
                  ) : null}
                  {materials.approvedTitle?.hasFile ? (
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
                          materials.approvedTitle!.fileName ??
                            "approved-title.pdf",
                          false,
                        )
                      }
                      className="mt-1 h-7 cursor-pointer rounded-none border-[#E2E8F0] px-2 text-xs text-[#0F172A] hover:bg-[#F0F9FF]"
                    >
                      <ExternalLink className="size-3" aria-hidden="true" />
                      <span>
                        {busyFile === "title" ? "Opening…" : "View Concept PDF"}
                      </span>
                    </Button>
                  ) : null}
                </div>
              ),
            },
            {
              label: "Proposal",
              value: materials.proposal
                ? `${materials.proposal.status} (v${materials.proposal.versionNumber ?? 1})`
                : "Not submitted",
            },
            {
              label: "SRS Document",
              value: (
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    {materials.srsDocument
                      ? `${materials.srsDocument.status} (v${materials.srsDocument.versionNumber ?? 1})`
                      : "Not submitted"}
                  </span>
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
                      className="h-7 cursor-pointer rounded-none border-[#E2E8F0] px-2 text-xs text-[#0F172A] hover:bg-[#F0F9FF]"
                    >
                      <Download className="size-3" aria-hidden="true" />
                      <span>
                        {busyFile === "srs" ? "Downloading…" : "Download SRS"}
                      </span>
                    </Button>
                  ) : null}
                </div>
              ),
            },
            {
              label: "GitHub Repository",
              value: materials.repository ? (
                <a
                  href={materials.repository.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full min-w-0 items-center gap-1 font-medium text-[#279FD8] hover:text-[#0F172A]"
                >
                  <span className="truncate">{materials.repository.url}</span>
                  <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                "Not registered"
              ),
            },
          ]}
        />
      </DrawerSection>

      <DrawerSection
        title="Group Members & Advisor"
        meta={
          <span className="text-xs text-[#64748B]">
            {advisor
              ? `Advisor: ${advisor.firstName} ${advisor.lastName}`
              : "Advisor: Unassigned"}
          </span>
        }
      >
        <ul className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] bg-white text-sm">
          {members.map((member) => (
            <li
              key={member.studentProfileId}
              className="flex items-center justify-between gap-2 px-3 py-2"
            >
              <div>
                <span className="font-medium text-[#0F172A]">
                  {member.firstName} {member.lastName}
                </span>
                <span className="ml-2 font-mono text-xs text-[#64748B]">
                  {member.studentId ?? member.username}
                </span>
              </div>
              {member.isLeader ? (
                <Badge
                  variant="outline"
                  className="rounded-none border-[#E2E8F0] bg-[#EAF7FE] font-medium text-[#3A5578]"
                >
                  Leader
                </Badge>
              ) : null}
            </li>
          ))}
        </ul>
      </DrawerSection>
    </div>
  );
}
