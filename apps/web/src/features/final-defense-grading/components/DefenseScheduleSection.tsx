"use client";

import { useState } from "react";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ConfirmActionDialog,
  DatePicker,
  DrawerKeyValueList,
  DrawerSection,
  ErrorAlert,
  FilterSelect,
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
    <DrawerSection
      title="Schedule & Examiner"
      meta={
        canEditSchedule ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => (editing ? setEditing(false) : openEditor())}
            className="h-8 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-2.5 text-xs text-[#0F172A] hover:bg-[#F0F9FF]"
          >
            <Settings2 className="size-3.5" aria-hidden="true" />
            <span>{editing ? "Close Edit" : "Edit Schedule"}</span>
          </Button>
        ) : undefined
      }
    >
      <DrawerKeyValueList
        items={[
          { label: "Academic Cycle", value: defense.academicCycle.name },
          {
            label: "Date & Time",
            value: (
              <span
                className={
                  defense.defenseDate ? "text-[#0F172A]" : "text-[#DC2626]"
                }
              >
                {formatDefenseDateTime(defense.defenseDate)}
              </span>
            ),
          },
          { label: "Venue", value: defense.venue ?? "TBD" },
          {
            label: "Assigned Examiner",
            value: (
              <span
                className={
                  defense.examiner ? "text-[#0F172A]" : "text-[#DC2626]"
                }
              >
                {defense.examiner
                  ? `${defense.examiner.firstName} ${defense.examiner.lastName}`
                  : "Unassigned"}
              </span>
            ),
          },
          ...(defense.notes ? [{ label: "Notes", value: defense.notes }] : []),
        ]}
      />

      {editing ? (
        <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
          {saveError ? <ErrorAlert error={saveError} /> : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-date`}
                className="block text-xs font-medium text-[#334155]"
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
                className="block text-xs font-medium text-[#334155]"
              >
                Defense Time
              </label>
              <Input
                id={`${idPrefix}-time`}
                type="time"
                value={editTime}
                disabled={isUpdating || !editDate}
                onChange={(e) => setEditTime(e.target.value)}
                className="h-10 rounded-none border-[#E2E8F0] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-venue`}
                className="block text-xs font-medium text-[#334155]"
              >
                Venue / Room
              </label>
              <Input
                id={`${idPrefix}-venue`}
                value={editVenue}
                disabled={isUpdating}
                onChange={(e) => setEditVenue(e.target.value)}
                placeholder="Room / Hall"
                className="h-10 rounded-none border-[#E2E8F0] text-sm"
              />
            </div>

            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#334155]">
                Assigned Examiner
              </span>
              <FilterSelect
                value={editExaminerId}
                onValueChange={setEditExaminerId}
                disabled={isUpdating}
                options={[
                  { value: "", label: "Unassigned" },
                  ...examiners.map((ex) => ({
                    value: ex.id,
                    label: `${ex.firstName} ${ex.lastName}`,
                  })),
                ]}
                ariaLabel="Assigned Examiner"
                searchPlaceholder="Search examiners..."
                className="w-full sm:w-full"
              />
            </div>

            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#334155]">
                Status
              </span>
              <FilterSelect
                value={editStatus}
                onValueChange={(value) => setEditStatus(value as DefenseStatus)}
                disabled={isUpdating}
                options={[
                  { value: "SCHEDULED", label: "Scheduled" },
                  { value: "IN_PROGRESS", label: "In Progress" },
                  { value: "COMPLETED", label: "Completed" },
                  ...(defense.submittedGradesCount === 0
                    ? [{ value: "CANCELLED", label: "Cancelled" }]
                    : []),
                ]}
                ariaLabel="Defense status"
                searchPlaceholder="Filter status..."
                className="w-full sm:w-full"
              />
            </div>

            <div className="space-y-1 sm:col-span-2 lg:col-span-1">
              <label
                htmlFor={`${idPrefix}-notes`}
                className="block text-xs font-medium text-[#334155]"
              >
                Notes
              </label>
              <Input
                id={`${idPrefix}-notes`}
                value={editNotes}
                disabled={isUpdating}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Optional defense notes..."
                className="h-10 rounded-none border-[#E2E8F0] text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isUpdating}
              onClick={() => setEditing(false)}
              className="rounded-none border-[#E2E8F0] text-[#0F172A] hover:bg-[#F2F2F2]"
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
    </DrawerSection>
  );
}
