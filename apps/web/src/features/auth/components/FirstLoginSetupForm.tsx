"use client";

import { useState, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { USER_ROLES } from "@/constants";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { extractZodFieldErrors } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import { useFirstLoginSetup } from "../hooks";
import { firstLoginSetupSchema } from "../schemas";
import { AuthCard } from "./AuthCard";

export function FirstLoginSetupForm() {
  const user = useAuthStore((s) => s.user);
  const setupMutation = useFirstLoginSetup();

  const [currentPassword, setCurrentPassword] = useState("");
  const [username, setUsername] = useState(user?.username ?? "");
  const [studentId, setStudentId] = useState(user?.studentId ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const isStudent = user?.role === USER_ROLES.STUDENT;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = firstLoginSetupSchema.safeParse({
      currentPassword,
      username,
      studentId: studentId || undefined,
      newPassword,
    });

    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    if (isStudent && !parsed.data.studentId) {
      setFieldErrors({ studentId: "Student ID is required" });
      return;
    }

    setFieldErrors({});
    setupMutation.mutate({
      currentPassword: parsed.data.currentPassword,
      username: parsed.data.username,
      newPassword: parsed.data.newPassword,
      ...(parsed.data.studentId ? { studentId: parsed.data.studentId } : {}),
    });
  };

  return (
    <AuthCard title="Account Setup">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <ErrorAlert
          error={setupMutation.error}
          title="Setup failed"
          onDismiss={() => setupMutation.reset()}
        />

        <FormField
          label="Temporary Password"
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
          label="New Username"
          htmlFor="username"
          required
          error={fieldErrors.username}
        >
          <Input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="h-10 rounded-none border-[#E2E8F0]"
          />
        </FormField>

        {isStudent ? (
          <FormField
            label="Student ID"
            htmlFor="studentId"
            required
            error={fieldErrors.studentId}
          >
            <Input
              id="studentId"
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="h-10 rounded-none border-[#E2E8F0]"
            />
          </FormField>
        ) : null}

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

        <LoadingButton
          type="submit"
          isLoading={setupMutation.isPending}
          loadingText="Saving setup..."
          className="h-10 w-full bg-[#48B5E8] text-white hover:bg-[#279FD8]"
        >
          Complete Setup
        </LoadingButton>
      </form>
    </AuthCard>
  );
}
