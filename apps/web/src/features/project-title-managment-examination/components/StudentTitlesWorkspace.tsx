"use client";

import { Save, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { USER_ROLES } from "@/constants";
import {
  ComingSoonCard,
  DashboardSkeleton,
  ErrorAlert,
  LoadingButton,
} from "@/shared/components";
import { useAuthStore } from "@/stores";
import { useTitleDraftController } from "../hooks";
import { ApprovedTitleBanner } from "./ApprovedTitleBanner";
import { MemberTitleRoundView } from "./MemberTitleRoundView";
import { TitleHistoryList } from "./TitleHistoryList";
import { PreviewRoundButton, TitlePreviewStep } from "./TitlePreviewStep";
import { TitleSlotCard } from "./TitleSlotCard";
import { TitleStatusBadge } from "./TitleStatusBadge";

export function StudentTitlesWorkspace() {
  const currentUser = useAuthStore((s) => s.user);
  const ctrl = useTitleDraftController();

  if (!currentUser || ctrl.query.isLoading) {
    return <DashboardSkeleton />;
  }

  if (currentUser.role !== USER_ROLES.STUDENT) {
    return (
      <ComingSoonCard
        title="Access Restricted"
        description="Project title submissions are only available to students."
      />
    );
  }

  if (ctrl.query.error) {
    return (
      <ErrorAlert
        error={ctrl.query.error}
        title="Unable to load project titles"
      />
    );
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
  const latestRejectedRound = !pendingReviewRound
    ? data.rounds.find((r) => r.status === "ALL_REJECTED") ?? null
    : null;
  const currentRoundNumber =
    data.activeRound?.roundNumber ?? data.rounds.length + 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-h1">Project Titles</h1>
          <p className="text-body">
            {data.group.name} · {data.group.academicCycle.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className="rounded-none border-border-default bg-bg-surface px-3 py-1 font-medium text-text-primary"
          >
            {data.isLeader ? "Group Leader" : "Group Member"}
          </Badge>
          {data.activeRound ? (
            <TitleStatusBadge kind="round" status={data.activeRound.status} />
          ) : (
            <TitleStatusBadge kind="round" status="NOT_STARTED" />
          )}
        </div>
      </div>

      {data.approvedTitle ? (
        <ApprovedTitleBanner
          title={data.approvedTitle}
          decision={approvedRound?.decision ?? null}
        />
      ) : !data.isLeader ? (
        <MemberTitleRoundView
          groupName={data.group.name}
          activeRound={data.activeRound}
          latestRejectedRound={latestRejectedRound}
          currentRoundNumber={currentRoundNumber}
        />
      ) : pendingReviewRound ? (
        <div className="border border-[#48B5E8] bg-[#EAF7FE] p-4 text-sm text-text-primary">
          <p className="font-semibold">
            Round {pendingReviewRound.roundNumber} is pending Examiner Committee
            review.
          </p>
          <p className="mt-1 text-text-body">
            Edits and new submissions are locked until the Examiner Committee
            records a decision.
          </p>
        </div>
      ) : (
        <section className="space-y-4">
          {latestRejectedRound ? (
            <div className="border border-[#DC2626]/40 bg-[#FEF2F2] p-4 text-sm text-text-primary">
              <p className="font-semibold text-[#DC2626]">
                Round {latestRejectedRound.roundNumber} was rejected — prepare
                Round {currentRoundNumber}
              </p>
              {latestRejectedRound.decision?.feedback ? (
                <p className="mt-1 text-text-body">
                  <span className="font-medium text-text-primary">
                    Committee feedback:{" "}
                  </span>
                  {latestRejectedRound.decision.feedback}
                </p>
              ) : null}
            </div>
          ) : null}

          {ctrl.formError ? (
            <ErrorAlert
              error={new Error(ctrl.formError)}
              title="Check title entries"
              onDismiss={ctrl.clearFormError}
            />
          ) : null}

          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-text-secondary">
              Round {currentRoundNumber} · Complete Steps 1–3, then preview
              &amp; submit
            </p>
            <button
              type="button"
              onClick={ctrl.toggleAllSlots}
              className="cursor-pointer text-xs font-medium text-[#279FD8] hover:underline"
            >
              {ctrl.allSlotsExpanded ? "Collapse all" : "Expand all"}
            </button>
          </div>

          <div className="space-y-3">
            {ctrl.slots.map((slot) => (
              <TitleSlotCard
                key={slot.slotIndex}
                slot={slot}
                isOpen={ctrl.expandedSlots[slot.slotIndex]}
                onToggle={() => ctrl.toggleSlot(slot.slotIndex)}
                readOnly={!data.canManageDraft}
                isUploading={ctrl.uploadingSlot === slot.slotIndex}
                isSaving={ctrl.savingSlot === slot.slotIndex}
                errors={ctrl.slotErrors[slot.slotIndex]}
                onChangeField={(field, val) =>
                  ctrl.updateSlotField(slot.slotIndex, field, val)
                }
                onSelectFile={(file) =>
                  void ctrl.handleUploadSlotPdf(slot.slotIndex, file)
                }
                onSaveSlotDraft={() =>
                  void ctrl.handleSaveSlotDraft(slot.slotIndex)
                }
              />
            ))}

            <TitlePreviewStep
              slots={ctrl.slots}
              readyCount={ctrl.readyCount}
              roundNumber={currentRoundNumber}
              isOpen={ctrl.previewOpen}
              canSubmit={data.canManageDraft}
              isSubmitting={ctrl.isSubmitting}
              onToggle={() => ctrl.setPreviewOpen((prev) => !prev)}
              onEditSlot={(slotIndex) => {
                if (!ctrl.expandedSlots[slotIndex]) {
                  ctrl.toggleSlot(slotIndex);
                }
              }}
              onSubmitRound={() => void ctrl.handleSubmitRound()}
            />
          </div>

          <div className="flex flex-col gap-3 border border-border-default bg-bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-text-secondary">
              Round {currentRoundNumber}:{" "}
              <span className="font-semibold text-text-primary">
                {ctrl.readyCount} of 3
              </span>{" "}
              title options ready
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <PreviewRoundButton onClick={ctrl.openPreview} />

              <LoadingButton
                type="button"
                variant="outline"
                isLoading={ctrl.isSavingDraft}
                loadingText="Saving draft..."
                onClick={() => void ctrl.handleSaveDraft()}
                className="h-10 border-border-default px-4 text-text-primary hover:bg-bg-hover"
              >
                <Save className="size-4" />
                <span>Save All Drafts</span>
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
          </div>
        </section>
      )}

      {data.rounds.some((round) => round.status !== "DRAFT") ? (
        <section className="space-y-3">
          <h2 className="text-h3">Submission &amp; Decision History</h2>
          <TitleHistoryList rounds={data.rounds} />
        </section>
      ) : null}
    </div>
  );
}
