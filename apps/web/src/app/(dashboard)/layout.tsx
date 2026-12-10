"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { DashboardShell } from "@/components/layout";
import { ROUTES } from "@/constants";
import { useLogout, useMe } from "@/features/identity-access-mngt/auth";
import { useAuthStore } from "@/stores";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { mutate: logout } = useLogout();

  useMe(!user);

  useEffect(() => {
    if (user && !user.firstLoginCompleted) {
      router.replace(ROUTES.AUTH.FIRST_LOGIN_SETUP);
    }
  }, [user, router]);

  return (
    <DashboardShell onLogout={() => logout()}>
      {children}
    </DashboardShell>
  );
}
