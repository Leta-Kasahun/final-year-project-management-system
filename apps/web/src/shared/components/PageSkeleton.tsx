import { Skeleton } from "@/components/ui/skeleton";

export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="space-y-4 border border-[#E2E8F0] bg-white p-6">
      <Skeleton className="h-6 w-48 rounded-none bg-[#E2E8F0]" />
      {Array.from({ length: fields }).map((_, idx) => (
        <div key={idx} className="space-y-2">
          <Skeleton className="h-4 w-28 rounded-none bg-[#E2E8F0]" />
          <Skeleton className="h-10 w-full rounded-none bg-[#E2E8F0]" />
        </div>
      ))}
      <Skeleton className="h-10 w-36 rounded-none bg-[#E2E8F0]" />
    </div>
  );
}

export function DrawerSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-[#E2E8F0]">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center sm:gap-4"
        >
          <Skeleton className="h-3.5 w-28 rounded-none bg-[#E2E8F0]" />
          <Skeleton className="h-4 w-48 max-w-full rounded-none bg-[#E2E8F0]" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 border border-[#E2E8F0] bg-white p-4">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-9 w-64 rounded-none bg-[#E2E8F0]" />
        <Skeleton className="h-9 w-32 rounded-none bg-[#E2E8F0]" />
      </div>
      <div className="space-y-2 pt-2">
        {Array.from({ length: rows }).map((_, idx) => (
          <Skeleton
            key={idx}
            className="h-12 w-full rounded-none bg-[#E2E8F0]"
          />
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="space-y-3 border border-[#E2E8F0] bg-white p-4"
          >
            <Skeleton className="h-4 w-24 rounded-none bg-[#E2E8F0]" />
            <Skeleton className="h-8 w-16 rounded-none bg-[#E2E8F0]" />
          </div>
        ))}
      </div>
      <TableSkeleton rows={4} />
    </div>
  );
}
