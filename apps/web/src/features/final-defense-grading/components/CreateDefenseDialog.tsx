"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DatePicker,
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
  SideDrawer,
} from "@/shared/components";
import { getFriendlyErrorMessage } from "@/shared/utils";
import { createDefenseSchema } from "../schemas";
import type {
  CreateDefensePayload,
  EligibleDefenseGroupItem,
  ExaminerOption,
} from "../types";
import { combineDateAndTimeToIso } from "../utils";

interface CreateDefenseDialogProps {
  open: boolean;
  groups: readonly EligibleDefenseGroupItem[];
  examiners: readonly ExaminerOption[];
  groupSearch: string;
  onGroupSearchChange: (value: string) => void;
  isLoadingGroups: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onCreate: (payload: CreateDefensePayload) => Promise<void>;
}

export function CreateDefenseDialog({
  open,
  groups,
  examiners,
  groupSearch,
  onGroupSearchChange,
  isLoadingGroups,
  isSubmitting,
  onClose,
  onCreate,
}: CreateDefenseDialogProps) {
  const [groupId, setGroupId] = useState("");
  const [examinerId, setExaminerId] = useState("");
  const [defenseDate, setDefenseDate] = useState("");
  const [defenseTime, setDefenseTime] = useState("09:00");
  const [venue, setVenue] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setGroupId("");
    setExaminerId("");
    setDefenseDate("");
    setDefenseTime("09:00");
    setVenue("");
    setNotes("");
    setFormError(null);
    onGroupSearchChange("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const isoDate = combineDateAndTimeToIso(defenseDate, defenseTime);
    const payload: CreateDefensePayload = {
      groupId,
      ...(examinerId ? { examinerId } : {}),
      ...(isoDate ? { defenseDate: isoDate } : {}),
      ...(venue.trim() ? { venue: venue.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    const parsed = createDefenseSchema.safeParse(payload);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check required fields");
      return;
    }

    try {
      await onCreate(payload);
      resetForm();
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err));
    }
  };

  const groupPlaceholder = isLoadingGroups
    ? "Loading eligible groups..."
    : groups.length === 0
      ? groupSearch
        ? "No eligible groups match your search"
        : "No eligible groups without a defense record"
      : `Select an eligible project group (${groups.length})...`;

  return (
    <SideDrawer
      open={open}
      onClose={() => {
        if (!isSubmitting) handleClose();
      }}
      size="md"
      dismissible={!isSubmitting}
      title="New Defense Record"
      subtitle="Select an eligible project group with an approved title to schedule its defense."
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={handleClose}
            className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
          >
            Cancel
          </Button>
          <LoadingButton
            type="submit"
            form="create-defense-form"
            isLoading={isSubmitting}
            loadingText="Creating..."
            disabled={!groupId}
            className="h-9 cursor-pointer rounded-none bg-brand-primary px-4 text-white hover:bg-brand-hover"
          >
            Create Defense Record
          </LoadingButton>
        </div>
      }
    >
      <form
        id="create-defense-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4"
      >
        {formError ? <ErrorAlert error={formError} /> : null}

        <FormField label="Search Eligible Groups" htmlFor="defense-group-search">
          <Input
            id="defense-group-search"
            value={groupSearch}
            disabled={isSubmitting}
            onChange={(e) => onGroupSearchChange(e.target.value)}
            placeholder="Filter groups by name or approved title..."
            className="h-9 rounded-none border-[#E2E8F0] text-sm"
          />
        </FormField>

        <FormField label="Project Group" htmlFor="defense-group" required>
          <FilterSelect
            value={groupId}
            disabled={isLoadingGroups || isSubmitting}
            onValueChange={(value) => {
              setGroupId(value);
              setFormError(null);
            }}
            options={[
              { value: "", label: groupPlaceholder },
              ...groups.map((g) => ({
                value: g.groupId,
                label: `${g.groupName} — ${g.approvedTitle.title} (${g.memberCount} members)`,
              })),
            ]}
            placeholder={groupPlaceholder}
            searchPlaceholder="Filter loaded groups..."
            ariaLabel="Project Group"
            className="w-full sm:w-full"
          />
        </FormField>

        <FormField label="Assigned Primary Examiner" htmlFor="defense-examiner">
          <FilterSelect
            value={examinerId}
            disabled={isSubmitting}
            onValueChange={setExaminerId}
            options={[
              { value: "", label: "Default / Assign later" },
              ...examiners.map((ex) => ({
                value: ex.id,
                label: `${ex.firstName} ${ex.lastName} (@${ex.username})`,
              })),
            ]}
            placeholder="Default / Assign later"
            searchPlaceholder="Search examiners..."
            ariaLabel="Assigned Primary Examiner"
            className="w-full sm:w-full"
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Defense Date" htmlFor="defense-date">
            <DatePicker
              id="defense-date"
              value={defenseDate}
              onChange={setDefenseDate}
              placeholder="Pick defense date"
            />
          </FormField>

          <FormField label="Defense Time" htmlFor="defense-time">
            <Input
              id="defense-time"
              type="time"
              value={defenseTime}
              disabled={isSubmitting || !defenseDate}
              onChange={(e) => setDefenseTime(e.target.value)}
              className="h-10 rounded-none border-[#E2E8F0] text-sm"
            />
          </FormField>
        </div>

        <FormField label="Venue / Room" htmlFor="defense-venue">
          <Input
            id="defense-venue"
            value={venue}
            disabled={isSubmitting}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="e.g. Lab 204 / Main Hall"
            className="h-10 rounded-none border-[#E2E8F0]"
          />
        </FormField>

        <FormField label="Defense Notes" htmlFor="defense-notes">
          <textarea
            id="defense-notes"
            rows={3}
            value={notes}
            disabled={isSubmitting}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional instructions or examination schedule notes..."
            className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#48B5E8]"
          />
        </FormField>
      </form>
    </SideDrawer>
  );
}
