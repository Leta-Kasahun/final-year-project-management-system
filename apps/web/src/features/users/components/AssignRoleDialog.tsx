"use client";

import { useState, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "@/constants";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
} from "@/shared/components";
import { useUpdateUser } from "../hooks";
import type { UserItem } from "../types";

export interface RoleActionTarget {
  user: UserItem;
  mode: "assign" | "reassign";
}

interface AssignRoleDialogProps {
  target: RoleActionTarget | null;
  onClose: () => void;
}

const ROLE_OPTIONS = Object.values(USER_ROLES).map((r) => ({
  label: ROLE_LABELS[r],
  value: r,
}));

function AssignRoleForm({
  target,
  onClose,
}: {
  target: RoleActionTarget;
  onClose: () => void;
}) {
  const mutation = useUpdateUser();
  const [role, setRole] = useState<UserRole>(target.user.role);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();

  const isReassign = target.mode === "reassign";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    const trimmedReason = reason.trim();
    if (isReassign && !trimmedReason) {
      setReasonError("Reason is required when reassigning a role");
      return;
    }
    if (trimmedReason.length > 250) {
      setReasonError("Reason must not exceed 250 characters");
      return;
    }

    setReasonError(undefined);
    mutation.mutate(
      {
        id: target.user.id,
        payload: {
          role,
          ...(trimmedReason ? { reason: trimmedReason } : {}),
        },
      },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
      <ErrorAlert
        error={mutation.error}
        title="Role update failed"
        onDismiss={() => mutation.reset()}
      />

      <div className="flex items-center justify-between border border-[#E2E8F0] bg-[#F2F2F2]/60 px-3 py-2 text-sm text-[#0F172A]">
        <span>
          <span className="font-medium">
            {target.user.firstName} {target.user.lastName}
          </span>{" "}
          <span className="font-mono text-xs text-[#64748B]">
            ({target.user.username})
          </span>
        </span>
        <span className="text-xs font-medium text-[#3A5578]">
          {ROLE_LABELS[target.user.role]}
        </span>
      </div>

      <FormField label="Role" htmlFor="assign-role" required>
        <FilterSelect
          value={role}
          onValueChange={(val) => setRole(val as UserRole)}
          options={ROLE_OPTIONS}
          className="sm:w-full"
        />
      </FormField>

      <FormField
        label="Reason"
        htmlFor="assign-role-reason"
        required={isReassign}
        error={reasonError}
      >
        <Input
          id="assign-role-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={
            isReassign
              ? "Enter reason for reassigning role"
              : "Optional reason for role assignment"
          }
          className="h-10 rounded-none border-[#E2E8F0]"
        />
      </FormField>

      <LoadingButton
        type="submit"
        isLoading={mutation.isPending}
        loadingText={isReassign ? "Reassigning..." : "Assigning..."}
        className="h-10 w-full bg-[#48B5E8] text-white hover:bg-[#279FD8]"
      >
        {isReassign ? "Reassign Role" : "Assign Role"}
      </LoadingButton>
    </form>
  );
}

export function AssignRoleDialog({ target, onClose }: AssignRoleDialogProps) {
  const isReassign = target?.mode === "reassign";

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="rounded-none border-[#E2E8F0] bg-white sm:max-w-md">
        <DialogHeader className="border-b border-[#E2E8F0] pb-3">
          <DialogTitle className="text-lg font-semibold text-[#0F172A]">
            {isReassign ? "Reassign Role" : "Assign Role"}
          </DialogTitle>
        </DialogHeader>

        {target ? (
          <AssignRoleForm
            key={`${target.user.id}-${target.mode}`}
            target={target}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
