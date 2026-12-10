"use client";

import { useState, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { extractZodFieldErrors } from "@/shared/utils";
import { useProvisionStudent } from "../hooks";
import { provisionStudentSchema } from "../schemas";

interface NewStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewStudentDialog({ open, onOpenChange }: NewStudentDialogProps) {
  const mutation = useProvisionStudent();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setFirstName("");
    setLastName("");
    setStudentId("");
    setEmail("");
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
    const parsed = provisionStudentSchema.safeParse({
      firstName,
      lastName,
      studentId: studentId || undefined,
      email: email || undefined,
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
        ...(parsed.data.studentId ? { studentId: parsed.data.studentId } : {}),
        ...(parsed.data.email ? { email: parsed.data.email } : {}),
      },
      {
        onSuccess: () => {
          resetForm();
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-none border-[#E2E8F0] bg-white sm:max-w-md">
        <DialogHeader className="border-b border-[#E2E8F0] pb-3">
          <DialogTitle className="text-lg font-semibold text-[#0F172A]">
            New Student
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
          <ErrorAlert
            error={mutation.error}
            title="Registration failed"
            onDismiss={() => mutation.reset()}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="First Name"
              htmlFor="new-firstName"
              required
              error={fieldErrors.firstName}
            >
              <Input
                id="new-firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>

            <FormField
              label="Last Name"
              htmlFor="new-lastName"
              required
              error={fieldErrors.lastName}
            >
              <Input
                id="new-lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Student ID"
              htmlFor="new-studentId"
              error={fieldErrors.studentId}
            >
              <Input
                id="new-studentId"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>

            <FormField
              label="Email"
              htmlFor="new-email"
              error={fieldErrors.email}
            >
              <Input
                id="new-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
            Create Student
          </LoadingButton>
        </form>

        {mutation.data ? (
          <div className="border border-[#10B981] bg-[#ECFDF5] p-3 text-sm text-[#0F172A]">
            <p className="font-semibold text-[#059669]">Credentials Created</p>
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
