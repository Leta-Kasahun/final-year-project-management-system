import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthCardProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <Card className="relative w-full max-w-lg overflow-visible rounded-none border border-[#E2E8F0] bg-white py-0 ring-0 shadow-sm">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-10 h-8 w-8 border-t-[3px] border-l-[3px] border-[#C06C47]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 z-10 h-8 w-8 border-r-[3px] border-b-[3px] border-[#C06C47]"
      />

      <CardHeader className="flex flex-col items-center space-y-2 rounded-none border-b border-[#E2E8F0] px-6 pt-6 pb-5 text-center sm:px-8">
        <span className="font-heading text-2xl font-semibold tracking-[0.28em] text-[#3A5578]">
          FYPMS
        </span>
        <CardTitle className="font-heading text-xl font-semibold tracking-tight text-[#0F172A]">
          {title}
        </CardTitle>
        {description ? (
          <CardDescription className="text-sm text-[#64748B]">
            {description}
          </CardDescription>
        ) : null}
      </CardHeader>

      <CardContent className="px-6 pt-6 pb-7 sm:px-8">{children}</CardContent>
    </Card>
  );
}
