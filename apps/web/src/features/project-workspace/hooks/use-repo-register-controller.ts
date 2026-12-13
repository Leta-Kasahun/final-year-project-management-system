"use client";

import { useState } from "react";
import { registerRepoSchema } from "../schemas";
import { useRegisterRepository } from "./use-workspace";

export function useRepoRegisterController() {
  const registerMutation = useRegisterRepository();
  const [urlValue, setUrlValue] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);

  function handleUrlChange(val: string) {
    setUrlValue(val);
    setUrlError(null);
  }

  async function handleRegister(groupId: string) {
    const result = registerRepoSchema.safeParse({ url: urlValue });
    if (!result.success) {
      setUrlError(result.error.issues[0]?.message ?? "Invalid repository URL");
      return;
    }
    await registerMutation.mutateAsync({ groupId, url: result.data.url });
    setUrlError(null);
  }

  return { urlValue, urlError, isPending: registerMutation.isPending, handleUrlChange, handleRegister };
}
