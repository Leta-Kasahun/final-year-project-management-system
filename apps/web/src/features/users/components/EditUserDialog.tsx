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
import { extractZodFieldErrors } from "@/shared/utils";
import { useUpdateUser } from "../hooks";
import { updateUserSchema } from "../schemas";
import type { UserItem } from "../types";

interface EditUserDialogProps {
  user: UserItem | null;
  onClose: () => void;
}

const ROLE_OPTIONS = Object.values(USER_ROLES).map((r) => ({
  label: ROLE_LABELS[r],
  value: r,
}));

function EditUserForm({
  user,
  onClose,
}: {
  user: UserItem;
  onClose: () => void;
}) {
  const mutation = useUpdateUser();
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [email, setEmail] = useState(user.email ?? "");
  const [role, setRole] = useState<UserRole>(user.role);
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    const parsed = updateUserSchema.safeParse({
      firstName,
      lastName,
      email: email || undefined,
      role,
      reason: reason || undefined,
    });

    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    mutation.mutate(
      {
        id: user.id,
        payload: {
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
          email: parsed.data.email || null,
          role: parsed.data.role,
          ...(parsed.data.reason ? { reason: parsed.data.reason } : {}),
        },
      },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
      <ErrorAlert
        error={mutation.error}
        title="Update failed"
        onDismiss={() => mutation.reset()}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          label="First Name"
          htmlFor="edit-firstName"
          required
          error={fieldErrors.firstName}
        >
          <Input
            id="edit-firstName"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="h-10 rounded-none border-[#E2E8F0]"
          />
        </FormField>

        <FormField
          label="Last Name"
          htmlFor="edit-lastName"
          required
          error={fieldErrors.lastName}
        >
          <Input
            id="edit-lastName"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className="h-10 rounded-none border-[#E2E8F0]"
          />
        </FormField>
      </div>

      <FormField label="Role" htmlFor="edit-role" required error={fieldErrors.role}>
        <FilterSelect
          value={role}
          onValueChange={(val) => setRole(val as UserRole)}
          options={ROLE_OPTIONS}
          className="sm:w-full"
        />
      </FormField>

      <FormField label="Email" htmlFor="edit-email" error={fieldErrors.email}>
        <Input
          id="edit-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-10 rounded-none border-[#E2E8F0]"
        />
      </FormField>

      <FormField label="Reason" htmlFor="edit-reason" error={fieldErrors.reason}>
        <Input
          id="edit-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Optional reason for role or account change"
          className="h-10 rounded-none border-[#E2E8F0]"
        />
      </FormField>

      <LoadingButton
        type="submit"
        isLoading={mutation.isPending}
        loadingText="Saving..."
        className="h-10 w-full bg-[#48B5E8] text-white hover:bg-[#279FD8]"
      >
        Save Changes
      </LoadingButton>
    </form>
  );
}

export function EditUserDialog({ user, onClose }: EditUserDialogProps) {
  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="rounded-none border-[#E2E8F0] bg-white sm:max-w-md">
        <DialogHeader className="border-b border-[#E2E8F0] pb-3">
          <DialogTitle className="text-lg font-semibold text-[#0F172A]">
            Edit User & Assign Role
          </DialogTitle>
        </DialogHeader>

        {user ? <EditUserForm key={user.id} user={user} onClose={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}
