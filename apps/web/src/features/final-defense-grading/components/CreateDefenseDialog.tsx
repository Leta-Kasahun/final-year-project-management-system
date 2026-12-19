"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DatePicker,
  ErrorAlert,
  FormField,
  LoadingButton,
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

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isSubmitting) handleClose();
      }}
    >
      <DialogContent
        className="w-[calc(100%-2rem)] rounded-none border-border-default bg-bg-surface p-6 sm:max-w-lg"
        showCloseButton={!isSubmitting}
      >
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-text-primary">
            Schedule / Initialize Final Defense
          </DialogTitle>
          <DialogDescription className="text-sm text-text-secondary">
            Select an eligible project group with an approved title to initialize its final defense record and grade sheets.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError ? <ErrorAlert error={formError} /> : null}

          <FormField label="Search Eligible Groups" htmlFor="defense-group-search">
            <Input
              id="defense-group-search"
              value={groupSearch}
              disabled={isSubmitting}
              onChange={(e) => onGroupSearchChange(e.target.value)}
              placeholder="Filter groups by name or approved title..."
              className="h-9 rounded-none border-border-default text-sm"
            />
          </FormField>

          <FormField label="Project Group" htmlFor="defense-group" required>
            <select
              id="defense-group"
              value={groupId}
              disabled={isLoadingGroups || isSubmitting}
              onChange={(e) => {
                setGroupId(e.target.value);
                setFormError(null);
              }}
              className="h-10 w-full rounded-none border border-border-default bg-bg-surface px-3 text-sm text-text-primary outline-none focus:border-brand-primary"
            >
              <option value="">
                {isLoadingGroups
                  ? "Loading eligible groups..."
                  : groups.length === 0
                    ? groupSearch
                      ? "No eligible groups match your search"
                      : "No eligible groups without a defense record"
                    : `Select an eligible project group (${groups.length})...`}
              </option>
              {groups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupName} — {g.approvedTitle.title} ({g.memberCount} members)
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Assigned Primary Examiner" htmlFor="defense-examiner">
            <select
              id="defense-examiner"
              value={examinerId}
              disabled={isSubmitting}
              onChange={(e) => setExaminerId(e.target.value)}
              className="h-10 w-full rounded-none border border-border-default bg-bg-surface px-3 text-sm text-text-primary outline-none focus:border-brand-primary"
            >
              <option value="">Default / Assign later</option>
              {examiners.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.firstName} {ex.lastName} (@{ex.username})
                </option>
              ))}
            </select>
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
                className="h-10 rounded-none border-border-default text-sm"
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
              className="h-10 rounded-none border-border-default"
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
              className="w-full rounded-none border border-border-default px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
            />
          </FormField>

          <div className="flex justify-end gap-2 border-t border-border-default pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={handleClose}
              className="cursor-pointer rounded-none border-border-default text-text-primary hover:bg-bg-hover"
            >
              Cancel
            </Button>
            <LoadingButton
              type="submit"
              isLoading={isSubmitting}
              loadingText="Creating..."
              disabled={!groupId}
              className="rounded-none bg-brand-primary text-white hover:bg-brand-hover"
            >
              Create Defense Record
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
