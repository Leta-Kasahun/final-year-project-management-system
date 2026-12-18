"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  FormSkeleton,
  LoadingButton,
} from "@/shared/components";
import type { SelectOption } from "@/shared/types";
import { notify } from "@/shared/utils";
import { useCycleRegistrations } from "../hooks/use-academic";
import { academicKeys } from "../hooks/use-academic";
import { academicService } from "../services/academic.service";
import type { ProjectGroup } from "../types";
import { formatPersonName, getGroupAdvisor } from "../utils/academic-groups.util";

interface ManageGroupDialogProps {
  group: ProjectGroup | null;
  onClose: () => void;
  advisorOptions: readonly SelectOption[];
  advisorsError: unknown;
}

export function ManageGroupDialog({
  group,
  onClose,
  advisorOptions,
  advisorsError,
}: ManageGroupDialogProps) {
  const client = useQueryClient();
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedAdvisorId, setSelectedAdvisorId] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown | null>(null);

  const registrationsQuery = useCycleRegistrations(group?.academicCycleId);

  const memberUserIds = useMemo(
    () => new Set(group?.members.map((m) => m.student.user.id) ?? []),
    [group],
  );

  const availableStudents = useMemo<SelectOption[]>(() => {
    const regs = registrationsQuery.data ?? [];
    return regs
      .filter(
        (reg) =>
          reg.student.memberships.length === 0 &&
          !memberUserIds.has(reg.student.user.id),
      )
      .map((reg) => ({
        value: reg.student.user.id,
        label: `${reg.student.user.firstName} ${reg.student.user.lastName} (${reg.student.user.studentId || reg.student.user.username})`,
      }));
  }, [registrationsQuery.data, memberUserIds]);

  const currentAdvisor = group ? getGroupAdvisor(group) : null;
  const isBusy = pendingAction !== null;

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSelectedStudentId("");
      setSelectedAdvisorId("");
      setActionError(null);
      onClose();
    }
  };

  async function runAction(
    key: string,
    operation: () => Promise<unknown>,
    successMessage: string,
    onDone?: () => void,
  ) {
    setActionError(null);
    setPendingAction(key);
    try {
      await operation();
      client.invalidateQueries({ queryKey: ["academic", "registrations"] });
      await client.invalidateQueries({
        queryKey: ["academic", "groups"],
        refetchType: "active",
      });
      notify.success(successMessage);
      onDone?.();
    } catch (error) {
      setActionError(error);
      notify.error(error);
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <Dialog open={Boolean(group)} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-none border-border-default bg-bg-surface sm:max-w-4xl">
        {group ? (
          <>
            <DialogHeader className="border-b border-border-default pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                <div>
                  <DialogTitle className="text-lg font-semibold text-text-primary">
                    {group.name}
                  </DialogTitle>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {group.academicCycle.name}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className="rounded-none border-border-default bg-secondary font-medium text-text-primary"
                >
                  {group.members.length} / 5 members
                </Badge>
              </div>
            </DialogHeader>

            <div className="space-y-5 pt-2">
              <ErrorAlert
                error={actionError}
                title="Action failed"
                onDismiss={() => setActionError(null)}
              />

              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-text-primary">
                    Members
                  </h3>
                  <span className="text-xs text-text-secondary">
                    3–5 members required
                  </span>
                </div>

                {group.members.length <= 3 ? (
                  <p className="border border-border-default bg-bg-main px-3 py-2 text-xs text-text-secondary">
                    Minimum of 3 members reached — add another member before
                    removing an existing one.
                  </p>
                ) : null}

                <div className="divide-y divide-border-default border border-border-default bg-bg-surface">
                  {group.members.map((member) => (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-medium text-text-primary">
                          {formatPersonName(member.student.user)}
                        </span>
                        {member.student.user.studentId ? (
                          <span className="text-xs text-text-secondary">
                            ({member.student.user.studentId})
                          </span>
                        ) : null}
                        {member.isLeader ? (
                          <Badge
                            variant="outline"
                            className="rounded-none border-[#48B5E8] bg-[#EAF7FE] font-medium text-[#279FD8]"
                          >
                            Leader
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2">
                        {!member.isLeader ? (
                          <LoadingButton
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            isLoading={pendingAction === `leader:${member.id}`}
                            loadingText="Updating..."
                            onClick={() =>
                              runAction(
                                `leader:${member.id}`,
                                () =>
                                  academicService.setLeader(
                                    group.id,
                                    member.id,
                                  ),
                                "Group leader updated.",
                              )
                            }
                            className="h-8 rounded-none border-border-default text-xs"
                          >
                            Make Leader
                          </LoadingButton>
                        ) : null}

                        <LoadingButton
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy || group.members.length <= 3}
                          isLoading={pendingAction === `remove:${member.id}`}
                          loadingText="Removing..."
                          title={
                            group.members.length <= 3
                              ? "A group must have at least 3 members."
                              : "Remove member"
                          }
                          onClick={() =>
                            runAction(
                              `remove:${member.id}`,
                              async () => {
                                await academicService.removeMember(member.id);
                                client.setQueryData<ProjectGroup[]>(
                                  academicKeys.groups(undefined),
                                  (existing = []) =>
                                    existing.map((item) =>
                                      item.id === group.id
                                        ? {
                                            ...item,
                                            members: item.members.filter(
                                              (m) => m.id !== member.id,
                                            ),
                                          }
                                        : item,
                                    ),
                                );
                              },
                              "Member removed.",
                            )
                          }
                          className="h-8 rounded-none border-border-default text-xs text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          Remove
                        </LoadingButton>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 gap-4 border-t border-border-default pt-4 sm:grid-cols-2">
                <FormField
                  label="Add registered member"
                  htmlFor="manage-add-member"
                  hint={
                    group.members.length >= 5
                      ? "Maximum of 5 members reached."
                      : !registrationsQuery.isLoading &&
                          !registrationsQuery.error &&
                          availableStudents.length === 0
                        ? "No ungrouped registered students available in this cycle."
                        : undefined
                  }
                >
                  {registrationsQuery.isLoading ? (
                    <FormSkeleton fields={1} />
                  ) : registrationsQuery.error ? (
                    <ErrorAlert error={registrationsQuery.error} />
                  ) : (
                    <div className="space-y-2">
                      <FilterSelect
                        ariaLabel="Add member"
                        value={selectedStudentId}
                        onValueChange={setSelectedStudentId}
                        options={availableStudents}
                        placeholder="Select registered student"
                        searchPlaceholder="Search registered students..."
                        className="!w-full"
                      />
                      <LoadingButton
                        type="button"
                        variant="outline"
                        disabled={
                          isBusy ||
                          !selectedStudentId ||
                          group.members.length >= 5
                        }
                        isLoading={pendingAction === "add-member"}
                        loadingText="Adding..."
                        onClick={() =>
                          runAction(
                            "add-member",
                            () =>
                              academicService.addMember(
                                group.id,
                                selectedStudentId,
                              ),
                            "Student added to group.",
                            () => setSelectedStudentId(""),
                          )
                        }
                        className="h-9 w-full rounded-none border-border-default"
                      >
                        Add Member
                      </LoadingButton>
                    </div>
                  )}
                </FormField>

                <FormField
                  label="Advisor assignment"
                  htmlFor="manage-assign-advisor"
                  hint={
                    currentAdvisor
                      ? `Current: ${formatPersonName(currentAdvisor)}`
                      : "Current: Not assigned"
                  }
                >
                  {advisorsError ? (
                    <ErrorAlert error={advisorsError} />
                  ) : (
                    <div className="space-y-2">
                      <FilterSelect
                        ariaLabel="Assign advisor"
                        value={selectedAdvisorId}
                        onValueChange={setSelectedAdvisorId}
                        options={advisorOptions}
                        placeholder="Select advisor"
                        searchPlaceholder="Search advisors..."
                        className="!w-full"
                      />
                      <LoadingButton
                        type="button"
                        disabled={isBusy || !selectedAdvisorId}
                        isLoading={pendingAction === "assign-advisor"}
                        loadingText="Assigning..."
                        onClick={() =>
                          runAction(
                            "assign-advisor",
                            () =>
                              academicService.assignAdvisor(
                                group.id,
                                selectedAdvisorId,
                              ),
                            "Advisor assigned successfully.",
                            () => setSelectedAdvisorId(""),
                          )
                        }
                        className="h-9 w-full bg-brand-primary text-white hover:bg-brand-hover"
                      >
                        {currentAdvisor ? "Reassign Advisor" : "Assign Advisor"}
                      </LoadingButton>
                    </div>
                  )}
                </FormField>
              </div>

              <div className="flex justify-end border-t border-border-default pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                  className="h-9 rounded-none border-border-default"
                >
                  Close
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
