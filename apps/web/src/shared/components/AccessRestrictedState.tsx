"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { ROUTES } from "@/constants";

interface AccessRestrictedStateProps {
  title?: string;
  description: string;
  backHref?: string;
  backLabel?: string;
}

export function AccessRestrictedState({
  title = "Access Restricted",
  description,
  backHref = ROUTES.DASHBOARD.ROOT,
  backLabel = "Return to Dashboard",
}: AccessRestrictedStateProps) {
  return (
    <div className="border border-[#E2E8F0] bg-white p-6">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center border border-[#E2E8F0] bg-[#FEF2F2] text-[#DC2626]">
            <ShieldAlert className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold text-[#0F172A]">{title}</h1>
            <p className="text-sm text-[#64748B]">{description}</p>
          </div>
        </div>
        <Link
          href={backHref}
          className="inline-flex h-9 shrink-0 items-center border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#334155] transition-colors hover:bg-[#F2F2F2]"
        >
          {backLabel}
        </Link>
      </div>
    </div>
  );
}
