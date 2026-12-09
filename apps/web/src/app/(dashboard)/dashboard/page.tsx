"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROLE_HOME_ROUTE } from "@/constants";
import { DashboardSkeleton } from "@/shared/components";
import { useAuthStore } from "@/stores";

export default function DashboardRootPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (user) {
      router.replace(ROLE_HOME_ROUTE[user.role]);
    }
  }, [user, router]);

  return <DashboardSkeleton />;
}
