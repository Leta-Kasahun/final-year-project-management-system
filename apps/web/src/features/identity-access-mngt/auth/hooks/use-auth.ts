"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ROLE_HOME_ROUTE, ROUTES } from "@/constants";
import { notify } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import { authService } from "../services";
import type {
  AuthResponseData,
  ChangePasswordPayload,
  FirstLoginSetupPayload,
  LoginPayload,
} from "../types";

export const AUTH_QUERY_KEY = ["auth", "me"] as const;

function useSyncAuthSession() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const queryClient = useQueryClient();

  return (data: AuthResponseData, successMessage: string) => {
    setSession(data.user, data.accessToken ?? null);
    queryClient.setQueryData(AUTH_QUERY_KEY, data.user);
    notify.success(successMessage);

    if (!data.user.firstLoginCompleted) {
      router.replace(ROUTES.AUTH.FIRST_LOGIN_SETUP);
      return;
    }
    if (data.user.mustChangePassword) {
      router.replace(ROUTES.AUTH.CHANGE_PASSWORD);
      return;
    }

    router.replace(ROLE_HOME_ROUTE[data.user.role] ?? ROUTES.DASHBOARD.ROOT);
  };
}

export function useMe(enabled = true) {
  const setSession = useAuthStore((s) => s.setSession);

  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      const data = await authService.getMe();
      setSession(data.user, data.accessToken ?? null);
      return data.user;
    },
    enabled,
    retry: false,
  });
}

export function useLogin() {
  const syncSession = useSyncAuthSession();
  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (data) => syncSession(data, "Logged in successfully"),
  });
}

export function useLogout() {
  const router = useRouter();
  const clearSession = useAuthStore((s) => s.clearSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      clearSession();
      queryClient.clear();
      notify.success("Logged out successfully");
      router.replace(ROUTES.AUTH.LOGIN);
    },
  });
}

export function useChangePassword() {
  const syncSession = useSyncAuthSession();
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) =>
      authService.changePassword(payload),
    onSuccess: (data) => syncSession(data, "Password updated successfully"),
  });
}

export function useFirstLoginSetup() {
  const router = useRouter();
  const clearSession = useAuthStore((s) => s.clearSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: FirstLoginSetupPayload) =>
      authService.completeFirstLoginSetup(payload),

    onSuccess: () => {
      clearSession();
      queryClient.clear();

      notify.success(
        "Account setup completed successfully. Please log in."
      );

      router.replace(ROUTES.AUTH.LOGIN);
    },
  });
}
