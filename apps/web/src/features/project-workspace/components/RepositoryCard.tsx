"use client";

import { ExternalLink, GitBranch } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { useRepoRegisterController } from "../hooks";
import type { RepositoryReferenceItem } from "../types";

interface RepositoryCardProps {
  groupId: string;
  repository: RepositoryReferenceItem | null;
  canRegister: boolean;
}

export function RepositoryCard({ groupId, repository, canRegister }: RepositoryCardProps) {
  const ctrl = useRepoRegisterController();
  return (
    <div className="border border-[#E2E8F0] bg-white">
      <div className="flex items-center gap-3 border-b border-[#E2E8F0] px-6 py-4">
        <GitBranch className="size-5 text-[#3A5578]" />
        <h2 className="text-base font-semibold text-[#0F172A]">GitHub Repository</h2>
        {repository?.isValidated ? <span className="ml-auto border border-[#16A34A] px-2 py-0.5 text-xs text-[#16A34A]">Validated</span> : null}
      </div>
      <div className="space-y-4 p-6">
        {repository ? (
          <div className="flex flex-wrap items-center gap-3">
            <a href={repository.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[#48B5E8] hover:text-[#279FD8] hover:underline">
              <ExternalLink className="size-3.5" />{repository.url}
            </a>
            <span className="text-xs text-[#64748B]">
              Registered by {repository.registeredBy.firstName} {repository.registeredBy.lastName} &middot;{" "}
              {new Date(repository.registeredAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
            </span>
          </div>
        ) : (
          <p className="text-sm text-[#64748B]">No GitHub repository has been registered yet.</p>
        )}
        {canRegister ? (
          <div className="space-y-3 border border-[#E2E8F0] bg-[#F2F2F2] p-4">
            <p className="text-sm font-medium text-[#0F172A]">{repository ? "Update Repository URL" : "Register Repository"}</p>
            {ctrl.urlError ? <ErrorAlert error={new Error(ctrl.urlError)} title="Invalid URL" /> : null}
            <FormField label="GitHub Repository URL" htmlFor="repo-url" required hint="Must be a public or private https://github.com repository URL.">
              <Input id="repo-url" type="url" value={ctrl.urlValue} onChange={(e) => ctrl.handleUrlChange(e.target.value)} placeholder="https://github.com/your-org/your-repo" className="h-10 rounded-none border-[#E2E8F0] text-sm" />
            </FormField>
            <LoadingButton isLoading={ctrl.isPending} loadingText="Registering..." onClick={() => void ctrl.handleRegister(groupId)} disabled={!ctrl.urlValue.trim()} className="bg-[#48B5E8] text-white hover:bg-[#279FD8]">
              <GitBranch className="mr-2 size-4" />{repository ? "Update Repository" : "Register Repository"}
            </LoadingButton>
          </div>
        ) : repository ? (
          <p className="text-xs text-[#64748B]">Only the group leader can update the repository URL.</p>
        ) : null}
      </div>
    </div>
  );
}
