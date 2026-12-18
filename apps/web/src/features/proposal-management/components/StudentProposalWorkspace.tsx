"use client";

import { useState } from "react";
import { Send, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { USER_ROLES } from "@/constants";
import {
  ComingSoonCard,
  DashboardSkeleton,
  ErrorAlert,
  LoadingButton,
} from "@/shared/components";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import {
  useDeleteProposal,
  useProposalPrerequisites,
  useProposals,
  useSubmitDraft,
} from "../hooks";
import { ProposalDetails } from "./ProposalDetails";
import { ProposalSubmissionForm } from "./ProposalSubmissionForm";

export function StudentProposalWorkspace() {
  const user = useAuthStore((s) => s.user);
  const [replacingFile, setReplacingFile] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const isStudent = user?.role === USER_ROLES.STUDENT;
  const prereqQuery = useProposalPrerequisites(isStudent);
  const proposalsQuery = useProposals(undefined, isStudent);

  const submitDraft = useSubmitDraft();
  const deleteProposal = useDeleteProposal();

  if (!user) return <DashboardSkeleton />;

  if (!isStudent) {
    return (
      <ComingSoonCard
        title="Access Restricted"
        description="Student proposal submission is only available to Student accounts."
      />
    );
  }

  if (prereqQuery.isLoading || proposalsQuery.isLoading) {
    return <DashboardSkeleton />;
  }

  const queryError = prereqQuery.error ?? proposalsQuery.error;
  if (queryError) {
    return <ErrorAlert error={queryError} title="Unable to load proposal workspace" />;
  }

  const prereq = prereqQuery.data?.data;
  const proposal = proposalsQuery.data?.data?.[0] ?? null;

  const handleSubmitDraft = async () => {
    if (!proposal) return;
    try {
      await submitDraft.mutateAsync(proposal.id);
      notify.success("Draft proposal submitted for committee review.");
    } catch (error) {
      notify.error(getFriendlyErrorMessage(error));
    }
  };

  const handleDelete = async () => {
    if (!proposal) return;
    try {
      await deleteProposal.mutateAsync(proposal.id);
      setDeleteConfirmOpen(false);
      setReplacingFile(false);
      notify.success("Proposal deleted.");
    } catch (error) {
      notify.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <div className="border border-[#E2E8F0] bg-white p-4">
        <h1 className="text-h2">My Proposal</h1>
        <p className="text-small mt-1">
          {prereq?.group
            ? `${prereq.group.name} (${prereq.group.academicCycleName})`
            : "Manage your group's project proposal submission and review feedback."}
        </p>
      </div>

      {prereq?.approvedTitle ? (
        <div className="border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#3A5578]">
            Approved Project Title (Round {prereq.approvedTitle.roundNumber})
          </p>
          <p className="mt-1 text-base font-semibold text-[#0F172A]">
            {prereq.approvedTitle.title}
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            {prereq.approvedTitle.description}
          </p>
        </div>
      ) : (
        <ErrorAlert
          error={
            prereq?.reason ??
            "Your group must have an approved project title before submitting a proposal."
          }
          title="Approved Title Prerequisite Required"
        />
      )}

      {proposal ? (
        <div className="space-y-6">
          {prereq?.isLeader &&
          (proposal.canSubmitDraft || proposal.canUpdateFile || proposal.canDelete) ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E2E8F0] bg-white p-4">
              <p className="text-sm text-[#334155]">
                {proposal.status === "DRAFT"
                  ? "This proposal is saved as a draft. Review your PDF, replace it if needed, or submit it to the Proposal Committee."
                  : "Committee review has not started yet. You can still replace the PDF or delete this initial submission."}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {proposal.canSubmitDraft ? (
                  <LoadingButton
                    type="button"
                    isLoading={submitDraft.isPending}
                    onClick={() => void handleSubmitDraft()}
                    className="h-9 rounded-none bg-[#48B5E8] px-3 text-white hover:bg-[#279FD8] cursor-pointer"
                  >
                    <Send className="size-4" />
                    <span>Submit for Review</span>
                  </LoadingButton>
                ) : null}
                {proposal.canUpdateFile ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReplacingFile((prev) => !prev)}
                    className="h-9 rounded-none border-[#E2E8F0] bg-white px-3 text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
                  >
                    <Upload className="size-4 text-[#3A5578]" />
                    <span>{replacingFile ? "Close Replace" : "Replace PDF"}</span>
                  </Button>
                ) : null}
                {proposal.canDelete ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDeleteConfirmOpen(true)}
                    className="h-9 rounded-none border-[#DC2626] bg-white px-3 text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="size-4" />
                    <span>Delete</span>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {prereq?.isLeader && replacingFile && proposal.canUpdateFile ? (
            <ProposalSubmissionForm
              mode="replace"
              proposalId={proposal.id}
              onSuccess={() => setReplacingFile(false)}
              onCancel={() => setReplacingFile(false)}
            />
          ) : null}

          {prereq?.isLeader && proposal.status === "REVISION_REQUESTED" ? (
            <div className="space-y-3">
              <div className="border border-[#3A5578] bg-[#EAF0F6] p-4">
                <p className="text-sm font-semibold text-[#0F172A]">
                  Revision Requested by Committee
                </p>
                <p className="mt-1 text-sm text-[#334155]">
                  Review the committee feedback below and upload your revised PDF to submit the next version.
                </p>
              </div>
              <ProposalSubmissionForm mode="revision" proposalId={proposal.id} />
            </div>
          ) : null}

          <ProposalDetails proposalId={proposal.id} />
        </div>
      ) : prereq?.canSubmit && prereq.approvedTitle ? (
        <ProposalSubmissionForm
          mode="create"
          approvedTitleId={prereq.approvedTitle.id}
        />
      ) : prereq?.hasActiveGroup && prereq.approvedTitle && !prereq.isLeader ? (
        <ComingSoonCard
          title="Waiting for Group Leader"
          description="Only your designated group leader can submit the initial proposal. Once submitted, you can view all versions, PDFs, and review feedback here."
        />
      ) : null}

      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-md rounded-none border-[#E2E8F0] bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-[#0F172A]">
              Delete Proposal
            </DialogTitle>
            <DialogDescription className="text-sm text-[#64748B]">
              This will remove your current{" "}
              {proposal?.status === "DRAFT" ? "draft" : "unreviewed"} proposal from active submissions while keeping audit history. You can upload a new proposal afterward.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
              className="h-9 rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
            >
              Cancel
            </Button>
            <LoadingButton
              type="button"
              isLoading={deleteProposal.isPending}
              onClick={() => void handleDelete()}
              className="h-9 rounded-none bg-[#DC2626] px-4 text-white hover:bg-[#B91C1C] cursor-pointer"
            >
              Confirm Delete
            </LoadingButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
