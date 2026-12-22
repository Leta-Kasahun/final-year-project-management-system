"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "@/constants";
import {
  DrawerKeyValueList,
  DrawerSection,
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
  SideDrawer,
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
  onPendingChange,
}: {
  target: RoleActionTarget;
  onClose: () => void;
  onPendingChange: (pending: boolean) => void;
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
    onPendingChange(true);
    mutation.mutate(
      {
        id: target.user.id,
        payload: {
          role,
          ...(trimmedReason ? { reason: trimmedReason } : {}),
        },
      },
      {
        onSuccess: () => onClose(),
        onSettled: () => onPendingChange(false),
      },
    );
  };

  return (
    <form
      id="assign-role-form"
      onSubmit={handleSubmit}
      className="divide-y divide-[#E2E8F0]"
      noValidate
    >
      <DrawerSection title="Account Summary">
        <DrawerKeyValueList
          items={[
            {
              label: "User",
              value: `${target.user.firstName} ${target.user.lastName}`,
            },
            { label: "Username", value: target.user.username, mono: true },
            { label: "Current Role", value: ROLE_LABELS[target.user.role] },
          ]}
        />
      </DrawerSection>

      <DrawerSection title="Role Update">
        <ErrorAlert
          error={mutation.error}
          title="Role update failed"
          onDismiss={() => mutation.reset()}
        />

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
      </DrawerSection>
    </form>
  );
}

export function AssignRoleDialog({ target, onClose }: AssignRoleDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const isReassign = target?.mode === "reassign";

  return (
    <SideDrawer
      open={Boolean(target)}
      onClose={onClose}
      size="md"
      dismissible={!isPending}
      title={isReassign ? "Reassign Role" : "Assign Role"}
      subtitle={
        target
          ? `${target.user.firstName} ${target.user.lastName}`
          : undefined
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={onClose}
            className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
          >
            Cancel
          </Button>
          <LoadingButton
            type="submit"
            form="assign-role-form"
            isLoading={isPending}
            loadingText={isReassign ? "Reassigning..." : "Assigning..."}
            className="h-9 cursor-pointer rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8]"
          >
            {isReassign ? "Reassign Role" : "Assign Role"}
          </LoadingButton>
        </div>
      }
    >
      {target ? (
        <AssignRoleForm
          key={`${target.user.id}-${target.mode}`}
          target={target}
          onClose={onClose}
          onPendingChange={setIsPending}
        />
      ) : null}
    </SideDrawer>
  );
}
