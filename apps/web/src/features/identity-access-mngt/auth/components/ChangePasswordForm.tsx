"use client";

import { useState, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { extractZodFieldErrors } from "@/shared/utils";
import { useChangePassword } from "../hooks";
import { changePasswordSchema } from "../schemas";
import { AuthCard } from "./AuthCard";

export function ChangePasswordForm() {
  const mutation = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    mutation.mutate({
      currentPassword: parsed.data.currentPassword,
      newPassword: parsed.data.newPassword,
    });
  };

  return (
    <AuthCard title="Change Password">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <ErrorAlert
          error={mutation.error}
          title="Password update failed"
          onDismiss={() => mutation.reset()}
        />

        <FormField
          label="Current Password"
          htmlFor="currentPassword"
          required
          error={fieldErrors.currentPassword}
        >
          <Input
            id="currentPassword"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="h-10 rounded-none border-[#E2E8F0]"
          />
        </FormField>

        <FormField
          label="New Password"
          htmlFor="newPassword"
          required
          hint="Minimum 8 characters"
          error={fieldErrors.newPassword}
        >
          <Input
            id="newPassword"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="h-10 rounded-none border-[#E2E8F0]"
          />
        </FormField>

        <FormField
          label="Confirm New Password"
          htmlFor="confirmPassword"
          required
          error={fieldErrors.confirmPassword}
        >
          <Input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="h-10 rounded-none border-[#E2E8F0]"
          />
        </FormField>

        <LoadingButton
          type="submit"
          isLoading={mutation.isPending}
          loadingText="Updating password..."
          className="h-10 w-full bg-[#48B5E8] text-white hover:bg-[#279FD8]"
        >
          Update Password
        </LoadingButton>
      </form>
    </AuthCard>
  );
}
