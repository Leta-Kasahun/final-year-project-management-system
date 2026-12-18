"use client";

import { useEffect } from "react";
import { ExternalLink, GitBranch } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FormField, LoadingButton } from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { useRepoRegisterController } from "../hooks";
import type { RepositoryReferenceItem } from "../types";

interface RepositoryCardProps {
  groupId: string;
  repository: RepositoryReferenceItem | null;
  canRegister: boolean;
}

export function RepositoryCard({
  groupId,
  repository,
  canRegister,
}: RepositoryCardProps) {
  const ctrl = useRepoRegisterController(repository?.url ?? "");

  useEffect(() => {
    ctrl.setUrlValue(repository?.url ?? "");
    // Sync only when saved repository URL changes from server
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository?.url]);

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <div className="flex items-center gap-3 border-b border-[#E2E8F0] bg-[#EAF0F6] px-4 py-3">
        <GitBranch className="size-4 text-[#3A5578]" />
        <h2 className="text-sm font-semibold text-[#0F172A]">
          GitHub Repository
        </h2>
        {repository?.isValidated ? (
          <span className="ml-auto border border-[#10B981] bg-[#10B981]/10 px-2 py-0.5 text-xs font-medium text-[#10B981]">
            Linked
          </span>
        ) : null}
      </div>

      <div className="space-y-4 p-4">
        {repository ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border border-[#E2E8F0] bg-[#F2F2F2]/50 px-3 py-2.5">
            <a
              href={repository.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-[#48B5E8] hover:text-[#279FD8] hover:underline"
            >
              <ExternalLink className="size-3.5 shrink-0" />
              <span className="truncate">{repository.url}</span>
            </a>
            <span className="text-xs text-[#64748B]">
              {repository.registeredBy.firstName}{" "}
              {repository.registeredBy.lastName} ·{" "}
              {formatDisplayDate(repository.updatedAt)}
            </span>
          </div>
        ) : (
          <p className="text-sm text-[#64748B]">
            No GitHub repository link registered yet.
          </p>
        )}

        {canRegister ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <FormField
                label={repository ? "Update Repository Link" : "Repository Link"}
                htmlFor="repo-url"
                error={ctrl.urlError ?? undefined}
                hint="Enter your team's https://github.com/owner/repo link."
              >
                <Input
                  id="repo-url"
                  type="url"
                  value={ctrl.urlValue}
                  onChange={(e) => ctrl.handleUrlChange(e.target.value)}
                  placeholder="https://github.com/your-org/your-repo"
                  className="h-10 rounded-none border-[#E2E8F0] bg-white text-sm"
                />
              </FormField>
            </div>
            <LoadingButton
              type="button"
              isLoading={ctrl.isPending}
              loadingText="Saving..."
              onClick={() => void ctrl.handleRegister(groupId)}
              disabled={!ctrl.urlValue.trim()}
              className="h-10 shrink-0 rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8] cursor-pointer"
            >
              <GitBranch className="size-4" />
              <span>{repository ? "Update Link" : "Save Link"}</span>
            </LoadingButton>
          </div>
        ) : null}
      </div>
    </div>
  );
}
