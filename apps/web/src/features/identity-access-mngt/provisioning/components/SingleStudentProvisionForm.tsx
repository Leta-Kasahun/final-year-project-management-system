"use client";

import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { extractZodFieldErrors } from "@/shared/utils";
import { useProvisionStudent } from "../hooks";
import { provisionStudentSchema } from "../schemas";

export function SingleStudentProvisionForm() {
  const mutation = useProvisionStudent();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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
          setFirstName("");
          setLastName("");
          setStudentId("");
          setEmail("");
        },
      },
    );
  };

  return (
    <Card className="rounded-none border-[#E2E8F0] bg-white py-0 ring-0 shadow-sm">
      <CardHeader className="flex flex-row items-center gap-2 border-b border-[#E2E8F0] px-6 py-4">
        <UserPlus className="size-5 text-[#3A5578]" />
        <CardTitle className="text-lg font-semibold text-[#0F172A]">
          Register Single Student
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 p-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <ErrorAlert
            error={mutation.error}
            title="Registration failed"
            onDismiss={() => mutation.reset()}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="First Name"
              htmlFor="firstName"
              required
              error={fieldErrors.firstName}
            >
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g. Sara"
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>

            <FormField
              label="Last Name"
              htmlFor="lastName"
              required
              error={fieldErrors.lastName}
            >
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g. Kebede"
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Student ID"
              htmlFor="studentId"
              error={fieldErrors.studentId}
            >
              <Input
                id="studentId"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="Optional"
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>

            <FormField
              label="Email"
              htmlFor="email"
              error={fieldErrors.email}
            >
              <Input
                id="email"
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
            loadingText="Provisioning..."
            className="h-10 w-full bg-[#48B5E8] text-white hover:bg-[#279FD8]"
          >
            Register Student
          </LoadingButton>
        </form>

        {mutation.data ? (
          <div className="border border-[#10B981] bg-[#ECFDF5] p-4 text-sm text-[#0F172A]">
            <p className="font-semibold text-[#059669]">
              Generated Login Credentials
            </p>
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
      </CardContent>
    </Card>
  );
}
