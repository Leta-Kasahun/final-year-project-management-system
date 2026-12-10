"use client";

import { useState, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { extractZodFieldErrors } from "@/shared/utils";
import { useLogin } from "../hooks";
import { loginSchema } from "../schemas";
import { AuthCard } from "./AuthCard";

export function LoginForm() {
  const loginMutation = useLogin();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    loginMutation.mutate(parsed.data);
  };

  return (
    <AuthCard title="Login">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <ErrorAlert
          error={loginMutation.error}
          title="Login failed"
          onDismiss={() => loginMutation.reset()}
        />

        <FormField
          label="Username"
          htmlFor="identifier"
          required
          error={fieldErrors.identifier}
        >
          <Input
            id="identifier"
            type="text"
            autoComplete="username"
            placeholder="Enter username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="h-10 rounded-none border-[#E2E8F0]"
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="password"
          required
          error={fieldErrors.password}
        >
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 rounded-none border-[#E2E8F0]"
          />
        </FormField>

        <LoadingButton
          type="submit"
          isLoading={loginMutation.isPending}
          loadingText="Logging in..."
          className="h-10 w-full bg-[#48B5E8] text-white hover:bg-[#279FD8]"
        >
          Login
        </LoadingButton>
      </form>
    </AuthCard>
  );
}
