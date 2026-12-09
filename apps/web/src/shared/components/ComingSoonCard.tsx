import { Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ComingSoonCardProps {
  title: string;
  description?: string;
}

export function ComingSoonCard({
  title,
  description = "This module is currently under development and will be available soon.",
}: ComingSoonCardProps) {
  return (
    <Card className="rounded-none border-[#E2E8F0] bg-white shadow-sm">
      <CardHeader className="border-b border-[#E2E8F0] pb-4">
        <CardTitle className="text-xl font-semibold text-[#0F172A]">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3 py-8 sm:flex-row sm:items-center">
        <div className="flex size-10 shrink-0 items-center justify-center border border-[#E2E8F0] bg-[#EAF7FE] text-[#48B5E8]">
          <Clock className="size-5" />
        </div>
        <div className="space-y-1">
          <p className="text-base font-medium text-[#0F172A]">Coming Soon</p>
          <p className="text-sm text-[#64748B]">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}
