"use client";

import Link from "next/link";
import { KeyRound, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS, ROUTES } from "@/constants";
import { DashboardSkeleton, PageHeader } from "@/shared/components";
import { useAuthStore } from "@/stores";

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="Manage your account security and profile preferences."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="border border-[#E2E8F0] bg-white py-0 shadow-none ring-0">
          <CardHeader className="border-b border-[#E2E8F0] py-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#0F172A]">
              <User className="size-4 text-[#3A5578]" />
              Account Identity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 py-4 text-sm text-[#334155]">
            <p>
              Signed in as{" "}
              <span className="font-semibold text-[#0F172A]">
                {user.firstName} {user.lastName}
              </span>{" "}
              ({ROLE_LABELS[user.role]}).
            </p>
            <Link
              href={ROUTES.PROFILE}
              className="inline-flex h-9 items-center border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F2F2F2]"
            >
              View Profile
            </Link>
          </CardContent>
        </Card>

        <Card className="border border-[#E2E8F0] bg-white py-0 shadow-none ring-0">
          <CardHeader className="border-b border-[#E2E8F0] py-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#0F172A]">
              <KeyRound className="size-4 text-[#3A5578]" />
              Password & Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 py-4 text-sm text-[#334155]">
            <p>
              Update your account password to keep your session and project
              records secure.
            </p>
            <Link
              href={ROUTES.AUTH.CHANGE_PASSWORD}
              className="inline-flex h-9 items-center bg-[#48B5E8] px-4 text-sm font-medium text-white transition-colors hover:bg-[#279FD8]"
            >
              Change Password
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
