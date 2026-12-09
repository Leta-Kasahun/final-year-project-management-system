"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  KeyRound,
  LogOut,
  Settings,
  User as UserIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/constants";
import { useAuthStore } from "@/stores";

interface UserMenuProps {
  onLogout?: () => void;
}

function getUserInitials(firstName?: string, lastName?: string): string {
  const first = firstName?.trim().charAt(0).toUpperCase() ?? "";
  const last = lastName?.trim().charAt(0).toUpperCase() ?? "";
  return `${first}${last}` || "U";
}

export function UserMenu({ onLogout }: UserMenuProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return (
      <Link
        href={ROUTES.AUTH.LOGIN}
        className="border border-[#E2E8F0] bg-[#48B5E8] px-3 py-1.5 text-sm font-medium text-white whitespace-nowrap hover:bg-[#279FD8] transition-colors"
      >
        Login
      </Link>
    );
  }

  const fullName = `${user.firstName} ${user.lastName}`.trim();
  const initials = getUserInitials(user.firstName, user.lastName);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="User menu"
            className="inline-flex items-center gap-2.5 px-2 py-1.5 text-[#0F172A] hover:bg-[#F0F9FF] transition-colors cursor-pointer"
          >
            <span
              data-circular="true"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#3A5578] text-xs font-semibold text-white"
            >
              {initials}
            </span>
            <span className="hidden max-w-[160px] truncate text-sm font-medium text-[#0F172A] whitespace-nowrap sm:inline">
              {fullName}
            </span>
            <ChevronDown className="hidden size-4 shrink-0 text-[#64748B] sm:inline" />
          </button>
        }
      />

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-52 rounded-none border border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
      >
        <DropdownMenuItem
          onClick={() => router.push(ROUTES.PROFILE)}
          className="cursor-pointer gap-2.5 rounded-none px-3 py-2 text-sm text-[#0F172A]"
        >
          <UserIcon className="size-4 shrink-0 text-[#3A5578]" />
          <span className="whitespace-nowrap">Profile</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => router.push(ROUTES.SETTINGS)}
          className="cursor-pointer gap-2.5 rounded-none px-3 py-2 text-sm text-[#0F172A]"
        >
          <Settings className="size-4 shrink-0 text-[#3A5578]" />
          <span className="whitespace-nowrap">Settings</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => router.push(ROUTES.AUTH.CHANGE_PASSWORD)}
          className="cursor-pointer gap-2.5 rounded-none px-3 py-2 text-sm text-[#0F172A]"
        >
          <KeyRound className="size-4 shrink-0 text-[#3A5578]" />
          <span className="whitespace-nowrap">Change Password</span>
        </DropdownMenuItem>

        {onLogout ? (
          <>
            <DropdownMenuSeparator className="my-1 bg-[#E2E8F0]" />
            <DropdownMenuItem
              variant="destructive"
              onClick={onLogout}
              className="cursor-pointer gap-2.5 rounded-none px-3 py-2 text-sm"
            >
              <LogOut className="size-4 shrink-0" />
              <span className="whitespace-nowrap">Logout</span>
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
