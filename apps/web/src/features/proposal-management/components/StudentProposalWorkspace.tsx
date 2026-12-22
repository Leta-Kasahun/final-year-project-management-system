"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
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
  AccessRestrictedState,
  DashboardSkeleton,
  ErrorAlert,
  LoadingButton,
  PageHeader,
  SideDrawer,
  TableToolbar,
} from "@/shared/components";
import { notify, triggerBlobDownload } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import {
  useDeleteProposal,
  useProposalPrerequisites,
  useProposals,
  useSubmitDraft,
} from "../hooks";
import { proposalService } from "../services";
import type { ProposalDto, ProposalVersionDto } from "../types";
import { ProposalHistoryDialog } from "./ProposalHistoryDialog";
import { ProposalPdfViewerDialog } from "./ProposalPdfViewerDialog";
import { ProposalSubmissionForm } from "./ProposalSubmissionForm";
import { StudentProposalsTable } from "./StudentProposalsTable";

type FormModalState =
  | { mode: "create" }
  | { mode: "replace"; proposalId: string }
  | { mode: "revision"; proposalId: string }
  | null;

export function StudentProposalWorkspace() {
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState("");
  const [formModal, setFormModal] = useState<FormModalState>(null);
  const [historyProposalId, setHistoryProposalId] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState<ProposalVersionDto | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<ProposalDto | null>(null);

  const isStudent = user?.role === USER_ROLES.STUDENT;
  const prereqQuery = useProposalPrerequisites(isStudent);
  const proposalsQuery = useProposals(undefined, isStudent);

  const submitDraft = useSubmitDraft();
  const deleteProposal = useDeleteProposal();

  if (!user) return <DashboardSkeleton />;

  if (!isStudent) {
    return (
      <AccessRestrictedState description="Student proposal submission is only available to students." />
    );
  }

  const prereq = prereqQuery.data?.data;
  const allProposals = proposalsQuery.data?.data ?? [];
  const query = search.trim().toLowerCase();
  const filteredProposals = query
    ? allProposals.filter(
        (p) =>
          (p.approvedTitle?.title ?? "").toLowerCase().includes(query) ||
          (p.currentVersion?.fileName ?? "").toLowerCase().includes(query),
      )
    : allProposals;

  const handleDownloadPdf = async (proposal: ProposalDto) => {
    if (!proposal.currentVersion) return;
    try {
      const blob = await proposalService.fetchVersionFileBlob(
        proposal.currentVersion.id,
        true,
      );
      triggerBlobDownload(blob, proposal.currentVersion.fileName);
    } catch (error) {
      notify.error(error);
    }
  };

  const handleSubmitDraft = async (proposal: ProposalDto) => {
    try {
      await submitDraft.mutateAsync(proposal.id);
      notify.success("Proposal submitted.");
    } catch (error) {
      notify.error(error);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProposal.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      notify.success("Proposal deleted.");
    } catch (error) {
      notify.error(error);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="My Proposal"
        description="Upload, submit, and track your group's formal project proposal."
      />

      {!prereqQuery.isLoading && prereq && !prereq.approvedTitle ? (
        <ErrorAlert
          error={prereq.reason ?? "An approved project title is required."}
          title="Approved Title Required"
        />
      ) : null}

      <TableToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search proposals..."
        actions={
          prereq?.canSubmit ? (
            <Button
              type="button"
              onClick={() => setFormModal({ mode: "create" })}
              className="h-10 rounded-none bg-[#3A5578] px-4 text-white hover:bg-[#2D4565] cursor-pointer"
            >
              <Upload className="size-4" />
              <span>Upload Proposal</span>
            </Button>
          ) : null
        }
      />

      <StudentProposalsTable
        proposals={filteredProposals}
        isLoading={prereqQuery.isLoading || proposalsQuery.isLoading}
        error={prereqQuery.error ?? proposalsQuery.error}
        isLeader={Boolean(prereq?.isLeader)}
        searchQuery={search}
        onPreviewPdf={(p) => setPreviewVersion(p.currentVersion ?? null)}
        onDownloadPdf={(p) => void handleDownloadPdf(p)}
        onOpenHistory={(p) => setHistoryProposalId(p.id)}
        onSubmitDraft={(p) => void handleSubmitDraft(p)}
        onReplaceFile={(p) =>
          setFormModal({ mode: "replace", proposalId: p.id })
        }
        onUploadRevision={(p) =>
          setFormModal({ mode: "revision", proposalId: p.id })
        }
        onDelete={setDeleteTarget}
      />

      <SideDrawer
        open={Boolean(formModal)}
        onClose={() => setFormModal(null)}
        size="md"
        title={
          formModal?.mode === "replace"
            ? "Replace Proposal PDF"
            : formModal?.mode === "revision"
              ? "Upload Revision"
              : "Upload Proposal"
        }
        subtitle="Upload a valid PDF proposal document for your group."
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFormModal(null)}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {formModal ? (
          <ProposalSubmissionForm
            mode={formModal.mode}
            proposalId={
              formModal.mode !== "create" ? formModal.proposalId : undefined
            }
            approvedTitleId={
              formModal.mode === "create"
                ? prereq?.approvedTitle?.id
                : undefined
            }
            onSuccess={() => setFormModal(null)}
          />
        ) : null}
      </SideDrawer>

      <ProposalHistoryDialog
        proposalId={historyProposalId}
        onClose={() => setHistoryProposalId(null)}
      />

      <ProposalPdfViewerDialog
        version={previewVersion}
        onClose={() => setPreviewVersion(null)}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="w-[95vw] rounded-none border-[#E2E8F0] bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-[#0F172A]">
              Delete Proposal
            </DialogTitle>
            <DialogDescription className="text-sm text-[#64748B]">
              Delete this proposal? Audit history will be preserved.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="h-9 rounded-none border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
            >
              Cancel
            </Button>
            <LoadingButton
              type="button"
              isLoading={deleteProposal.isPending}
              onClick={() => void handleConfirmDelete()}
              className="h-9 rounded-none bg-[#DC2626] px-4 text-white hover:bg-[#B91C1C] cursor-pointer"
            >
              Delete
            </LoadingButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
