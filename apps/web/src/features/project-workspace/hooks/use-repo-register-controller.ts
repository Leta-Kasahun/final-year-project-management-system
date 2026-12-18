"use client";

import { useState } from "react";
import { registerRepoSchema } from "../schemas";
import { useRegisterRepository } from "./use-workspace";

export function useRepoRegisterController(initialUrl = "") {
  const registerMutation = useRegisterRepository();
  const [urlValue, setUrlValue] = useState(initialUrl);
  const [urlError, setUrlError] = useState<string | null>(null);

  function handleUrlChange(val: string) {
    setUrlValue(val);
    if (urlError) setUrlError(null);
  }

  async function handleRegister(groupId: string) {
    const result = registerRepoSchema.safeParse({ url: urlValue });
    if (!result.success) {
      setUrlError(result.error.issues[0]?.message ?? "Invalid repository URL");
      return;
    }
    try {
      await registerMutation.mutateAsync({ groupId, url: result.data.url });
      setUrlError(null);
    } catch {
      // Handled by mutation onError
    }
  }

  return {
    urlValue,
    urlError,
    isPending: registerMutation.isPending,
    setUrlValue,
    handleUrlChange,
    handleRegister,
  };
}
