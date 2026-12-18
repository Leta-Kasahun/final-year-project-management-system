import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface ReportMetricCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
}

export function ReportMetricCard({
  label,
  value,
  icon: Icon,
}: ReportMetricCardProps) {
  return (
    <Card className="rounded-none border border-[#E2E8F0] bg-white py-0 ring-0 shadow-sm">
      <CardContent className="flex items-center justify-between gap-3 p-4">
        <div className="space-y-1">
          <p className="text-sm text-[#64748B]">{label}</p>
          <p className="text-2xl font-semibold text-[#0F172A]">{value}</p>
        </div>
        <div className="flex size-10 shrink-0 items-center justify-center border border-[#E2E8F0] bg-[#EAF7FE] text-[#48B5E8]">
          <Icon className="size-5" />
        </div>
      </CardContent>
    </Card>
  );
}
