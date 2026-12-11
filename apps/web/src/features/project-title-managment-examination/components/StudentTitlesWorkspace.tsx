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
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E2E8F0] bg-white p-4">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A]">
            Project Title Management
          </h1>
          <p className="text-sm text-[#64748B]">
            {data.group.name} • {data.group.academicCycle.name}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="border border-[#E2E8F0] bg-[#F2F2F2] px-3 py-1 text-xs font-medium text-[#334155]">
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
        <div className="border border-[#48B5E8] bg-[#EAF7FE] p-4 text-sm text-[#0F172A]">
          <p className="font-semibold">
            Round {pendingReviewRound.roundNumber} is currently pending Examiner Committee review.
          </p>
          <p className="mt-1 text-xs text-[#334155]">
            New edits or submissions are locked until the Examiner Committee records a decision.
          </p>
        </div>
      ) : (
        <section className="space-y-4">
          {!data.isLeader ? (
            <div className="border border-[#E2E8F0] bg-[#F2F2F2] p-4 text-sm text-[#334155]">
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
            <div className="flex flex-wrap items-center justify-end gap-3 border border-[#E2E8F0] bg-white p-4">
              <LoadingButton
                type="button"
                variant="outline"
                isLoading={ctrl.isSavingDraft}
                loadingText="Saving draft..."
                onClick={() => void ctrl.handleSaveDraft()}
                className="h-10 border-[#E2E8F0] px-4 text-[#0F172A] hover:bg-[#F0F9FF]"
              >
                <Save className="size-4" />
                <span>Save Draft</span>
              </LoadingButton>

              <LoadingButton
                type="button"
                isLoading={ctrl.isSubmitting}
                loadingText="Submitting round..."
                onClick={() => void ctrl.handleSubmitRound()}
                className="h-10 bg-[#48B5E8] px-5 text-white hover:bg-[#279FD8]"
              >
                <Send className="size-4" />
                <span>Submit 3 Titles for Examination</span>
              </LoadingButton>
            </div>
          ) : null}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F172A]">
          Submission & Decision History
        </h2>
        <TitleHistoryList rounds={data.rounds} />
      </section>
    </div>
  );
}
