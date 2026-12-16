"use client";

import { useState } from "react";
import { Settings2 } from "lucide-react";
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
  DashboardSkeleton,
  DatePicker,
  ErrorAlert,
  LoadingButton,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import type {
  DefenseDetailItem,
  DefenseStatus,
  ExaminerOption,
  UpdateDefensePayload,
} from "../types";
import {
  GRADE_MAXIMA,
  HISTORY_ACTION_LABELS,
  TOTAL_DEFENSE_MARKS,
  computePreviewTotal,
  type StudentGradeFormRow,
} from "../utils";
import { DefenseMaterialsPanel } from "./DefenseMaterialsPanel";
import { DefenseStatusBadge } from "./DefenseStatusBadge";

interface DefenseGradingDialogProps {
  open: boolean;
  isLoading: boolean;
  error: unknown;
  defense?: DefenseDetailItem | undefined;
  examiners: readonly ExaminerOption[];
  gradeRows: Record<string, StudentGradeFormRow>;
  gradingError: string | null;
  canGrade: boolean;
  isUpdating: boolean;
  isSavingDraft: boolean;
  isSubmittingGrades: boolean;
  onClose: () => void;
  onUpdateDefense: (
    defenseId: string,
    payload: UpdateDefensePayload,
  ) => Promise<void>;
  onUpdateRow: (studentId: string, patch: Partial<StudentGradeFormRow>) => void;
  onApplyGroupMarks: (marks: {
    documentationMark: string;
    implementationMark: string;
    proposalMark: string;
  }) => void;
  onSaveDraft: () => void;
  onSubmitGrades: () => void;
}

export function DefenseGradingDialog({
  open,
  isLoading,
  error,
  defense,
  examiners,
  gradeRows,
  gradingError,
  canGrade,
  isUpdating,
  isSavingDraft,
  isSubmittingGrades,
  onClose,
  onUpdateDefense,
  onUpdateRow,
  onApplyGroupMarks,
  onSaveDraft,
  onSubmitGrades,
}: DefenseGradingDialogProps) {
  const [groupDoc, setGroupDoc] = useState("");
  const [groupImpl, setGroupImpl] = useState("");
  const [groupProp, setGroupProp] = useState("");
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [editDate, setEditDate] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editExaminerId, setEditExaminerId] = useState("");
  const [editStatus, setEditStatus] = useState<DefenseStatus>("SCHEDULED");
  const [editNotes, setEditNotes] = useState("");

  const openScheduleEditor = () => {
    if (!defense) return;
    setEditDate(
      defense.defenseDate ? defense.defenseDate.slice(0, 10) : "",
    );
    setEditVenue(defense.venue ?? "");
    setEditExaminerId(defense.examiner?.id ?? "");
    setEditStatus(defense.status);
    setEditNotes(defense.notes ?? "");
    setEditingSchedule(true);
  };

  const handleSaveSchedule = async () => {
    if (!defense) return;
    await onUpdateDefense(defense.id, {
      examinerId: editExaminerId || null,
      defenseDate: editDate ? `${editDate}T09:00:00.000Z` : null,
      venue: editVenue.trim() || null,
      notes: editNotes.trim() || null,
      ...(editStatus !== defense.status ? { status: editStatus } : {}),
    });
    setEditingSchedule(false);
  };

  const hasEditableRows = Object.values(gradeRows).some(
    (r) => r.status !== "SUBMITTED",
  );
  const isBusy = isSavingDraft || isSubmittingGrades;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto rounded-none border-border-default bg-bg-surface">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-text-primary">
            {defense
              ? `${defense.groupName} — Final Defense & Grading`
              : "Final Defense Record"}
          </DialogTitle>
          <DialogDescription className="text-sm text-text-secondary">
            Review project deliverables and enter marks using the 30/30/20/20 grading structure (100 total).
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <DashboardSkeleton />
        ) : error ? (
          <ErrorAlert error={error} title="Unable to load defense details" />
        ) : defense ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border border-border-default bg-bg-main/60 px-4 py-2.5 text-sm">
              <div className="flex flex-wrap items-center gap-4 text-text-body">
                <span>
                  Cycle:{" "}
                  <strong className="text-text-primary">
                    {defense.academicCycle.name}
                  </strong>
                </span>
                <span>
                  Date:{" "}
                  <strong className="text-text-primary">
                    {defense.defenseDate
                      ? formatDisplayDate(defense.defenseDate)
                      : "Not set"}
                  </strong>
                </span>
                <span>
                  Venue:{" "}
                  <strong className="text-text-primary">
                    {defense.venue ?? "TBD"}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                {defense.status !== "CANCELLED" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      editingSchedule
                        ? setEditingSchedule(false)
                        : openScheduleEditor()
                    }
                    className="h-7 rounded-none border-border-default px-2.5 text-xs text-text-primary hover:bg-bg-hover cursor-pointer"
                  >
                    <Settings2 className="size-3.5" />
                    <span>{editingSchedule ? "Close Edit" : "Edit Schedule"}</span>
                  </Button>
                ) : null}
                <DefenseStatusBadge kind="defense" status={defense.status} />
              </div>
            </div>

            {editingSchedule ? (
              <div className="space-y-3 border border-border-default bg-bg-surface p-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-text-body">
                      Defense Date
                    </label>
                    <DatePicker
                      value={editDate}
                      onChange={setEditDate}
                      placeholder="Select date"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-text-body">
                      Venue
                    </label>
                    <Input
                      value={editVenue}
                      onChange={(e) => setEditVenue(e.target.value)}
                      placeholder="Room / Hall"
                      className="h-10 rounded-none border-border-default text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-text-body">
                      Assigned Examiner
                    </label>
                    <select
                      value={editExaminerId}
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
                    <label className="block text-xs font-medium text-text-body">
                      Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as DefenseStatus)
                      }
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
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-text-body">
                    Notes
                  </label>
                  <Input
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Optional defense notes..."
                    className="h-9 rounded-none border-border-default text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <LoadingButton
                    type="button"
                    size="sm"
                    isLoading={isUpdating}
                    loadingText="Saving..."
                    onClick={() => void handleSaveSchedule()}
                    className="bg-brand-primary text-white hover:bg-brand-hover"
                  >
                    Save Defense Details
                  </LoadingButton>
                </div>
              </div>
            ) : null}

            <DefenseMaterialsPanel defense={defense} />

            {canGrade && hasEditableRows && defense.status !== "CANCELLED" ? (
              <div className="space-y-2 border border-border-default bg-bg-active/40 p-3">
                <div className="text-xs font-semibold uppercase tracking-wide text-text-primary">
                  Quick Fill Shared Group Marks (Optional)
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                  <Input
                    type="number"
                    min={0}
                    max={GRADE_MAXIMA.DOCUMENTATION}
                    step="0.5"
                    value={groupDoc}
                    onChange={(e) => setGroupDoc(e.target.value)}
                    placeholder={`Documentation (/${GRADE_MAXIMA.DOCUMENTATION})`}
                    className="h-9 rounded-none border-border-default bg-bg-surface text-xs"
                  />
                  <Input
                    type="number"
                    min={0}
                    max={GRADE_MAXIMA.IMPLEMENTATION}
                    step="0.5"
                    value={groupImpl}
                    onChange={(e) => setGroupImpl(e.target.value)}
                    placeholder={`Implementation (/${GRADE_MAXIMA.IMPLEMENTATION})`}
                    className="h-9 rounded-none border-border-default bg-bg-surface text-xs"
                  />
                  <Input
                    type="number"
                    min={0}
                    max={GRADE_MAXIMA.PROPOSAL}
                    step="0.5"
                    value={groupProp}
                    onChange={(e) => setGroupProp(e.target.value)}
                    placeholder={`Proposal (/${GRADE_MAXIMA.PROPOSAL})`}
                    className="h-9 rounded-none border-border-default bg-bg-surface text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      onApplyGroupMarks({
                        documentationMark: groupDoc,
                        implementationMark: groupImpl,
                        proposalMark: groupProp,
                      })
                    }
                    className="h-9 rounded-none border-brand-primary bg-bg-surface text-xs font-medium text-brand-hover hover:bg-bg-active cursor-pointer"
                  >
                    Apply to Draft Rows
                  </Button>
                </div>
              </div>
            ) : null}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-text-primary">
                  Examiner Grading Sheet (30 / 30 / 20 / 20)
                </h3>
                <span className="text-xs text-text-secondary">
                  {defense.submittedGradesCount} of {defense.memberCount} locked
                </span>
              </div>

              {gradingError ? <ErrorAlert error={gradingError} /> : null}

              <div className="space-y-3">
                {defense.members.map((member) => {
                  const row = gradeRows[member.studentProfileId];
                  const isLocked =
                    !canGrade ||
                    row?.status === "SUBMITTED" ||
                    defense.status === "CANCELLED";
                  const previewTotal = row ? computePreviewTotal(row) : null;

                  return (
                    <div
                      key={member.studentProfileId}
                      className="space-y-3 border border-border-default bg-bg-surface p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-2">
                        <div>
                          <span className="text-sm font-semibold text-text-primary">
                            {member.firstName} {member.lastName}
                          </span>
                          <span className="ml-2 text-xs text-text-secondary">
                            {member.studentId ?? member.username}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-text-primary">
                            Total:{" "}
                            {previewTotal !== null
                              ? `${previewTotal} / ${TOTAL_DEFENSE_MARKS}`
                              : "Incomplete"}
                          </span>
                          <DefenseStatusBadge
                            kind="grade"
                            status={row?.status ?? "DRAFT"}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-text-body">
                            Documentation (max {GRADE_MAXIMA.DOCUMENTATION})
                          </label>
                          <Input
                            type="number"
                            min={0}
                            max={GRADE_MAXIMA.DOCUMENTATION}
                            step="0.5"
                            disabled={isLocked}
                            value={row?.documentationMark ?? ""}
                            onChange={(e) =>
                              onUpdateRow(member.studentProfileId, {
                                documentationMark: e.target.value,
                              })
                            }
                            className="h-9 rounded-none border-border-default text-sm"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-text-body">
                            Implementation (max {GRADE_MAXIMA.IMPLEMENTATION})
                          </label>
                          <Input
                            type="number"
                            min={0}
                            max={GRADE_MAXIMA.IMPLEMENTATION}
                            step="0.5"
                            disabled={isLocked}
                            value={row?.implementationMark ?? ""}
                            onChange={(e) =>
                              onUpdateRow(member.studentProfileId, {
                                implementationMark: e.target.value,
                              })
                            }
                            className="h-9 rounded-none border-border-default text-sm"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-text-body">
                            Proposal (max {GRADE_MAXIMA.PROPOSAL})
                          </label>
                          <Input
                            type="number"
                            min={0}
                            max={GRADE_MAXIMA.PROPOSAL}
                            step="0.5"
                            disabled={isLocked}
                            value={row?.proposalMark ?? ""}
                            onChange={(e) =>
                              onUpdateRow(member.studentProfileId, {
                                proposalMark: e.target.value,
                              })
                            }
                            className="h-9 rounded-none border-border-default text-sm"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-text-body">
                            Individual (max {GRADE_MAXIMA.INDIVIDUAL})
                          </label>
                          <Input
                            type="number"
                            min={0}
                            max={GRADE_MAXIMA.INDIVIDUAL}
                            step="0.5"
                            disabled={isLocked}
                            value={row?.individualMark ?? ""}
                            onChange={(e) =>
                              onUpdateRow(member.studentProfileId, {
                                individualMark: e.target.value,
                              })
                            }
                            className="h-9 rounded-none border-border-default text-sm"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-text-body">
                          Examiner Remarks (Optional)
                        </label>
                        <Input
                          type="text"
                          disabled={isLocked}
                          value={row?.comments ?? ""}
                          placeholder="Feedback on defense performance, documentation, or implementation..."
                          onChange={(e) =>
                            onUpdateRow(member.studentProfileId, {
                              comments: e.target.value,
                            })
                          }
                          className="h-9 rounded-none border-border-default text-xs"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {canGrade && hasEditableRows && defense.status !== "CANCELLED" ? (
                <div className="flex flex-wrap justify-end gap-2 border-t border-border-default pt-3">
                  <LoadingButton
                    type="button"
                    variant="outline"
                    disabled={isBusy}
                    isLoading={isSavingDraft}
                    loadingText="Saving draft..."
                    onClick={onSaveDraft}
                    className="border-border-default text-text-primary hover:bg-bg-hover"
                  >
                    Save Draft Scores
                  </LoadingButton>
                  <LoadingButton
                    type="button"
                    disabled={isBusy}
                    isLoading={isSubmittingGrades}
                    loadingText="Submitting..."
                    onClick={onSubmitGrades}
                    className="bg-brand-primary text-white hover:bg-brand-hover"
                  >
                    Submit Examiner Grades
                  </LoadingButton>
                </div>
              ) : null}
            </div>

            <div className="space-y-2 border-t border-border-default pt-4">
              <h3 className="text-sm font-semibold text-text-primary">
                Defense &amp; Grading History
              </h3>
              {defense.history.length === 0 ? (
                <p className="text-xs text-text-secondary">
                  No history entries recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-border-default border border-border-default bg-bg-surface text-xs">
                  {defense.history.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                    >
                      <div>
                        <span className="font-semibold text-text-primary">
                          {HISTORY_ACTION_LABELS[entry.action]}
                        </span>
                        <span className="ml-2 text-text-secondary">
                          by {entry.actor.firstName} {entry.actor.lastName}
                        </span>
                        {entry.newStatus ? (
                          <span className="ml-2 text-text-body">
                            ({entry.previousStatus ? `${entry.previousStatus} → ` : ""}
                            {entry.newStatus})
                          </span>
                        ) : null}
                      </div>
                      <span className="text-text-secondary">
                        {formatDisplayDate(entry.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
