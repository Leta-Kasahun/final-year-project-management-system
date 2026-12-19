"use client";

import { useState } from "react";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ConfirmActionDialog,
  DatePicker,
  ErrorAlert,
  LoadingButton,
} from "@/shared/components";
import { getFriendlyErrorMessage } from "@/shared/utils";
import type {
  DefenseDetailItem,
  DefenseStatus,
  ExaminerOption,
  UpdateDefensePayload,
} from "../types";
import {
  combineDateAndTimeToIso,
  formatDefenseDateTime,
  splitIsoDateTime,
} from "../utils";
import { DefenseStatusBadge } from "./DefenseStatusBadge";

interface DefenseScheduleSectionProps {
  defense: DefenseDetailItem;
  examiners: readonly ExaminerOption[];
  isUpdating: boolean;
  onUpdateDefense: (
    defenseId: string,
    payload: UpdateDefensePayload,
  ) => Promise<void>;
}

export function DefenseScheduleSection({
  defense,
  examiners,
  isUpdating,
  onUpdateDefense,
}: DefenseScheduleSectionProps) {
  const [editing, setEditing] = useState(false);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("09:00");
  const [editVenue, setEditVenue] = useState("");
  const [editExaminerId, setEditExaminerId] = useState("");
  const [editStatus, setEditStatus] = useState<DefenseStatus>("SCHEDULED");
  const [editNotes, setEditNotes] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const canEditSchedule =
    defense.status !== "CANCELLED" && defense.status !== "COMPLETED";

  const openEditor = () => {
    const split = splitIsoDateTime(defense.defenseDate);
    setEditDate(split.date);
    setEditTime(split.time);
    setEditVenue(defense.venue ?? "");
    setEditExaminerId(defense.examiner?.id ?? "");
    setEditStatus(defense.status);
    setEditNotes(defense.notes ?? "");
    setSaveError(null);
    setEditing(true);
  };

  const commitSave = async () => {
    setSaveError(null);
    try {
      await onUpdateDefense(defense.id, {
        examinerId: editExaminerId || null,
        defenseDate: combineDateAndTimeToIso(editDate, editTime),
        venue: editVenue.trim() || null,
        notes: editNotes.trim() || null,
        ...(editStatus !== defense.status ? { status: editStatus } : {}),
      });
      setConfirmCancelOpen(false);
      setEditing(false);
    } catch (err) {
      setConfirmCancelOpen(false);
      setSaveError(getFriendlyErrorMessage(err));
    }
  };

  const handleSaveClick = () => {
    if (editStatus === "CANCELLED" && defense.status !== "CANCELLED") {
      setConfirmCancelOpen(true);
      return;
    }
    void commitSave();
  };

  const idPrefix = `defense-schedule-${defense.id}`;

  return (
    <div className="space-y-3">
      <div className="space-y-2.5 border border-border-default bg-bg-main/60 p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-1 gap-x-6 gap-y-2 text-text-body sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="block text-xs text-text-secondary">Academic Cycle</span>
              <strong className="font-medium text-text-primary">
                {defense.academicCycle.name}
              </strong>
            </div>
            <div>
              <span className="block text-xs text-text-secondary">Date &amp; Time</span>
              <strong
                className={
                  defense.defenseDate
                    ? "font-medium text-text-primary"
                    : "font-medium text-text-error"
                }
              >
                {formatDefenseDateTime(defense.defenseDate)}
              </strong>
            </div>
            <div>
              <span className="block text-xs text-text-secondary">Venue</span>
              <strong className="font-medium text-text-primary">
                {defense.venue ?? "TBD"}
              </strong>
            </div>
            <div>
              <span className="block text-xs text-text-secondary">Assigned Examiner</span>
              <strong
                className={
                  defense.examiner
                    ? "font-medium text-text-primary"
                    : "font-medium text-text-error"
                }
              >
                {defense.examiner
                  ? `${defense.examiner.firstName} ${defense.examiner.lastName}`
                  : "Unassigned"}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start">
            {canEditSchedule ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => (editing ? setEditing(false) : openEditor())}
                className="h-8 cursor-pointer rounded-none border-border-default px-2.5 text-xs text-text-primary hover:bg-bg-hover"
              >
                <Settings2 className="size-3.5" aria-hidden="true" />
                <span>{editing ? "Close Edit" : "Edit Schedule"}</span>
              </Button>
            ) : null}
            <DefenseStatusBadge kind="defense" status={defense.status} />
          </div>
        </div>

        {defense.notes ? (
          <div className="border-t border-border-default pt-2 text-xs text-text-body">
            <span className="font-semibold text-text-secondary">Notes: </span>
            <span>{defense.notes}</span>
          </div>
        ) : null}
      </div>

      {editing ? (
        <div className="space-y-3 border border-border-default bg-bg-surface p-4">
          {saveError ? <ErrorAlert error={saveError} /> : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-date`}
                className="block text-xs font-medium text-text-body"
              >
                Defense Date
              </label>
              <DatePicker
                id={`${idPrefix}-date`}
                value={editDate}
                onChange={setEditDate}
                placeholder="Select date"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-time`}
                className="block text-xs font-medium text-text-body"
              >
                Defense Time
              </label>
              <Input
                id={`${idPrefix}-time`}
                type="time"
                value={editTime}
                disabled={isUpdating || !editDate}
                onChange={(e) => setEditTime(e.target.value)}
                className="h-10 rounded-none border-border-default text-sm"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-venue`}
                className="block text-xs font-medium text-text-body"
              >
                Venue / Room
              </label>
              <Input
                id={`${idPrefix}-venue`}
                value={editVenue}
                disabled={isUpdating}
                onChange={(e) => setEditVenue(e.target.value)}
                placeholder="Room / Hall"
                className="h-10 rounded-none border-border-default text-sm"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-examiner`}
                className="block text-xs font-medium text-text-body"
              >
                Assigned Examiner
              </label>
              <select
                id={`${idPrefix}-examiner`}
                value={editExaminerId}
                disabled={isUpdating}
                onChange={(e) => setEditExaminerId(e.target.value)}
                className="h-10 w-full rounded-none border border-border-default bg-bg-surface px-2.5 text-sm text-text-primary outline-none focus:border-brand-primary"
              >
                <option value="">Unassigned</option>
                {examiners.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.firstName} {ex.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-status`}
                className="block text-xs font-medium text-text-body"
              >
                Status
              </label>
              <select
                id={`${idPrefix}-status`}
                value={editStatus}
                disabled={isUpdating}
                onChange={(e) => setEditStatus(e.target.value as DefenseStatus)}
                className="h-10 w-full rounded-none border border-border-default bg-bg-surface px-2.5 text-sm text-text-primary outline-none focus:border-brand-primary"
              >
                <option value="SCHEDULED">Scheduled</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                {defense.submittedGradesCount === 0 ? (
                  <option value="CANCELLED">Cancelled</option>
                ) : null}
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2 lg:col-span-1">
              <label
                htmlFor={`${idPrefix}-notes`}
                className="block text-xs font-medium text-text-body"
              >
                Notes
              </label>
              <Input
                id={`${idPrefix}-notes`}
                value={editNotes}
                disabled={isUpdating}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Optional defense notes..."
                className="h-10 rounded-none border-border-default text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border-default pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isUpdating}
              onClick={() => setEditing(false)}
              className="rounded-none border-border-default text-text-primary hover:bg-bg-hover"
            >
              Cancel
            </Button>
            <LoadingButton
              type="button"
              size="sm"
              isLoading={isUpdating}
              loadingText="Saving..."
              onClick={handleSaveClick}
              className="rounded-none bg-brand-primary text-white hover:bg-brand-hover"
            >
              Save Defense Details
            </LoadingButton>
          </div>
        </div>
      ) : null}

      <ConfirmActionDialog
        open={confirmCancelOpen}
        onOpenChange={setConfirmCancelOpen}
        title="Cancel Final Defense?"
        description={`You are about to mark ${defense.groupName}'s defense as CANCELLED.`}
        consequence="Once cancelled, this defense record can no longer be edited or reopened."
        confirmLabel="Cancel Defense"
        loadingText="Cancelling..."
        isLoading={isUpdating}
        destructive
        onConfirm={() => void commitSave()}
      />
    </div>
  );
}
