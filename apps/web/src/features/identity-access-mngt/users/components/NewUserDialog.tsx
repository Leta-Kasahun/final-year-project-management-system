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
import { useCreateUser } from "../hooks";
import { createUserSchema } from "../schemas";

interface NewUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ROLE_OPTIONS = Object.values(USER_ROLES).map((r) => ({
  label: ROLE_LABELS[r],
  value: r,
}));

export function NewUserDialog({ open, onOpenChange }: NewUserDialogProps) {
  const mutation = useCreateUser();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<UserRole>(USER_ROLES.ADVISOR);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setFirstName("");
    setLastName("");
    setEmail("");
    setUsername("");
    setRole(USER_ROLES.ADVISOR);
    setFieldErrors({});
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
      mutation.reset();
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = createUserSchema.safeParse({
      firstName,
      lastName,
      email: email || undefined,
      username: username || undefined,
      role,
    });

    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    mutation.mutate(
      {
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        role: parsed.data.role,
        ...(parsed.data.email ? { email: parsed.data.email } : {}),
        ...(parsed.data.username ? { username: parsed.data.username } : {}),
      },
      { onSuccess: () => resetForm() },
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-none border-[#E2E8F0] bg-white sm:max-w-md">
        <DialogHeader className="border-b border-[#E2E8F0] pb-3">
          <DialogTitle className="text-lg font-semibold text-[#0F172A]">
            New User
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
          <ErrorAlert
            error={mutation.error}
            title="Creation failed"
            onDismiss={() => mutation.reset()}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="First Name"
              htmlFor="user-firstName"
              required
              error={fieldErrors.firstName}
            >
              <Input
                id="user-firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>

            <FormField
              label="Last Name"
              htmlFor="user-lastName"
              required
              error={fieldErrors.lastName}
            >
              <Input
                id="user-lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>
          </div>

          <FormField label="Role" htmlFor="user-role" required error={fieldErrors.role}>
            <FilterSelect
              value={role}
              onValueChange={(val) => setRole(val as UserRole)}
              options={ROLE_OPTIONS}
              className="sm:w-full"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Username" htmlFor="user-username" error={fieldErrors.username}>
              <Input
                id="user-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Auto-generated if empty"
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>

            <FormField label="Email" htmlFor="user-email" error={fieldErrors.email}>
              <Input
                id="user-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Optional"
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>
          </div>

          <LoadingButton
            type="submit"
            isLoading={mutation.isPending}
            loadingText="Creating..."
            className="h-10 w-full bg-[#48B5E8] text-white hover:bg-[#279FD8]"
          >
            Create User
          </LoadingButton>
        </form>

        {mutation.data ? (
          <div className="border border-[#E2E8F0] bg-[#EAF7FE] p-3 text-sm text-[#0F172A]">
            <p className="font-semibold text-[#3A5578]">Credentials Created</p>
            <p className="mt-1">
              Username:{" "}
              <span className="font-mono font-semibold">
                {mutation.data.credentials.username}
              </span>
            </p>
            <p>
              Temporary Password:{" "}
              <span className="font-mono font-semibold">
                {mutation.data.credentials.temporaryPassword}
              </span>
            </p>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
