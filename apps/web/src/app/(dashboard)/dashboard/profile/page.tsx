"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/constants";
import { DashboardSkeleton } from "@/shared/components";
import { useAuthStore } from "@/stores";

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return <DashboardSkeleton />;
  }

  const rows = [
    { label: "Full Name", value: `${user.firstName} ${user.lastName}` },
    { label: "Username", value: user.username },
    { label: "Role", value: ROLE_LABELS[user.role] },
    { label: "Email", value: user.email ?? "—" },
    ...(user.studentId ? [{ label: "Student ID", value: user.studentId }] : []),
  ];

  return (
    <Card className="rounded-none border-[#E2E8F0] bg-white shadow-sm">
      <CardHeader className="border-b border-[#E2E8F0] pb-4">
        <CardTitle className="text-xl font-semibold text-[#0F172A]">
          Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-[#E2E8F0] py-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="text-sm font-medium text-[#64748B]">
              {row.label}
            </span>
            <span className="text-sm font-medium text-[#0F172A]">
              {row.value}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
