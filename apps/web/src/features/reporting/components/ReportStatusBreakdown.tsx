interface ReportStatusBreakdownProps {
  title: string;
  counts: Readonly<Record<string, number>>;
}

export function ReportStatusBreakdown({
  title,
  counts,
}: ReportStatusBreakdownProps) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

  return (
    <section className="space-y-4 border border-[#E2E8F0] bg-white p-5">
      <h2 className="text-base font-semibold text-[#0F172A]">{title}</h2>
      <div className="space-y-4">
        {Object.entries(counts).map(([status, count]) => {
          const percentage = total > 0 ? (count / total) * 100 : 0;
          return (
            <div key={status} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="capitalize text-[#334155]">
                  {status.toLowerCase().replaceAll("_", " ")}
                </span>
                <span className="font-medium tabular-nums text-[#0F172A]">
                  {count}
                </span>
              </div>
              <div
                className="h-2 w-full bg-[#F2F2F2]"
                role="meter"
                aria-label={`${status} count`}
                aria-valuemin={0}
                aria-valuemax={Math.max(total, 1)}
                aria-valuenow={count}
              >
                <div
                  className="h-full bg-[#48B5E8]"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
