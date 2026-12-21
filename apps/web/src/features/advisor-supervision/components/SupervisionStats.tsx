interface StatItem {
  label: string;
  value: number | string;
  tone?: "default" | "brand" | "accent" | "success" | "error";
}

const TONE_STYLES: Record<NonNullable<StatItem["tone"]>, string> = {
  default: "text-[#0F172A]",
  brand: "text-[#279FD8]",
  accent: "text-[#3A5578]",
  success: "text-[#3A5578]",
  error: "text-[#DC2626]",
};

export function SupervisionStats({ items }: { items: readonly StatItem[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
      {items.map((item) => (
        <div
          key={item.label}
          className="border border-[#E2E8F0] bg-white p-4"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
            {item.label}
          </p>
          <p
            className={`mt-2 text-2xl font-semibold ${TONE_STYLES[item.tone ?? "default"]}`}
          >
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}
