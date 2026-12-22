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
    <SideDrawer
      open={open}
      onClose={() => handleOpenChange(false)}
      size="md"
      dismissible={!mutation.isPending}
      title="New User"
      subtitle="Create a staff or committee account and generate temporary credentials."
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => handleOpenChange(false)}
            className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
          >
            Close
          </Button>
          <LoadingButton
            type="submit"
            form="new-user-form"
            isLoading={mutation.isPending}
            loadingText="Creating..."
            className="h-9 cursor-pointer rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8]"
          >
            Create User
          </LoadingButton>
        </div>
      }
    >
      <div className="divide-y divide-[#E2E8F0]">
        <form
          id="new-user-form"
          onSubmit={handleSubmit}
          className="space-y-4 pb-4"
          noValidate
        >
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

          <FormField
            label="Role"
            htmlFor="user-role"
            required
            error={fieldErrors.role}
          >
            <FilterSelect
              value={role}
              onValueChange={(val) => setRole(val as UserRole)}
              options={ROLE_OPTIONS}
              className="sm:w-full"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Username"
              htmlFor="user-username"
              error={fieldErrors.username}
            >
              <Input
                id="user-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Auto-generated if empty"
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>

            <FormField
              label="Email"
              htmlFor="user-email"
              error={fieldErrors.email}
            >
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
        </form>

        {mutation.data ? (
          <DrawerSection title="Credentials Created">
            <DrawerKeyValueList
              items={[
                {
                  label: "Username",
                  value: mutation.data.credentials.username,
                  mono: true,
                },
                {
                  label: "Temporary Password",
                  value: mutation.data.credentials.temporaryPassword,
                  mono: true,
                },
              ]}
            />
          </DrawerSection>
        ) : null}
      </div>
    </SideDrawer>
  );
}
