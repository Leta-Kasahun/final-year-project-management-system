import type { ReactNode } from "react";
import { CurrentYear } from "@/shared/components";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F2F2F2]">
      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        {children}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white px-4 py-3 text-center text-xs text-[#64748B]">
        &copy; <CurrentYear /> Final Year Student Project Management. All rights reserved.
      </footer>
    </div>
  );
}
