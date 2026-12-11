"use client";

import { Save, Send } from "lucide-react";
import {
  ComingSoonCard,
  DashboardSkeleton,
  ErrorAlert,
  LoadingButton,
} from "@/shared/components";
import { useTitleDraftController } from "../hooks";
import { ApprovedTitleBanner } from "./ApprovedTitleBanner";
import { TitleHistoryList } from "./TitleHistoryList";
import { TitleSlotCard } from "./TitleSlotCard";
import { TitleStatusBadge } from "./TitleStatusBadge";

export function StudentTitlesWorkspace() {
  const ctrl = useTitleDraftController();

  if (ctrl.query.isLoading) {
    return <DashboardSkeleton />;
  }

  if (ctrl.query.error) {
    return <ErrorAlert error={ctrl.query.error} title="Unable to load project titles" />;
  }

  const data = ctrl.data;
  if (!data?.group) {
    return (
      <ComingSoonCard
        title="No Active Project Group"
        description="You must be assigned to an active project group by the Department Head before submitting project titles."
      />
    );
  }

  const approvedRound = data.rounds.find(
    (r) => r.status === "APPROVED_TITLE_SELECTED",
  );
  const pendingReviewRound =
    data.activeRound && data.activeRound.status !== "DRAFT"
      ? data.activeRound
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-border-default bg-bg-surface p-4">
        <div>
          <h1 className="text-h2">Project Title Management</h1>
          <p className="text-small">
            {data.group.name} • {data.group.academicCycle.name}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="border border-border-default bg-bg-main px-3 py-1 text-xs font-medium text-text-body">
            {data.isLeader ? "Group Leader" : "Group Member (Read-Only)"}
          </span>
          {data.activeRound ? (
            <TitleStatusBadge kind="round" status={data.activeRound.status} />
          ) : null}
        </div>
      </div>

      {data.approvedTitle ? (
        <ApprovedTitleBanner
          title={data.approvedTitle}
          decision={approvedRound?.decision ?? null}
        />
      ) : pendingReviewRound ? (
        <div className="border border-brand-primary bg-bg-active p-4 text-sm text-text-primary">
          <p className="font-semibold">
            Round {pendingReviewRound.roundNumber} is currently pending Examiner Committee review.
          </p>
          <p className="mt-1 text-xs text-text-body">
            New edits or submissions are locked until the Examiner Committee records a decision.
          </p>
        </div>
      ) : (
        <section className="space-y-4">
          {!data.isLeader ? (
            <div className="border border-border-default bg-bg-main p-4 text-sm text-text-body">
              Only your designated group leader can edit drafts, upload PDFs, or submit the 3-title round.
            </div>
          ) : null}

          {ctrl.formError ? (
            <ErrorAlert error={new Error(ctrl.formError)} title="Validation issue" />
          ) : null}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {ctrl.slots.map((slot) => (
              <TitleSlotCard
                key={slot.slotIndex}
                slot={slot}
                readOnly={!data.canManageDraft}
                isUploading={ctrl.uploadingSlot === slot.slotIndex}
                errors={ctrl.slotErrors[slot.slotIndex]}
                onChangeField={(field, val) =>
                  ctrl.updateSlotField(slot.slotIndex, field, val)
                }
                onSelectFile={(file) =>
                  void ctrl.handleUploadSlotPdf(slot.slotIndex, file)
                }
              />
            ))}
          </div>

          {data.canManageDraft ? (
            <div className="flex flex-wrap items-center justify-end gap-3 border border-border-default bg-bg-surface p-4">
              <LoadingButton
                type="button"
                variant="outline"
                isLoading={ctrl.isSavingDraft}
                loadingText="Saving draft..."
                onClick={() => void ctrl.handleSaveDraft()}
                className="h-10 border-border-default px-4 text-text-primary hover:bg-bg-hover"
              >
                <Save className="size-4" />
                <span>Save Draft</span>
              </LoadingButton>

              <LoadingButton
                type="button"
                isLoading={ctrl.isSubmitting}
                loadingText="Submitting round..."
                onClick={() => void ctrl.handleSubmitRound()}
                className="h-10 bg-brand-primary px-5 text-white hover:bg-brand-hover"
              >
                <Send className="size-4" />
                <span>Submit 3 Titles for Examination</span>
              </LoadingButton>
            </div>
          ) : null}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-h4">Submission & Decision History</h2>
        <TitleHistoryList rounds={data.rounds} />
      </section>
    </div>
  );
}
