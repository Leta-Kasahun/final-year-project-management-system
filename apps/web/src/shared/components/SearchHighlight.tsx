interface SearchHighlightProps {
  text: string | null | undefined;
  query?: string | undefined;
  fallback?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function SearchHighlight({
  text,
  query,
  fallback = "—",
}: SearchHighlightProps) {
  if (!text) return <>{fallback}</>;

  const trimmed = query?.trim();
  if (!trimmed) return <>{text}</>;

  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark
            key={idx}
            className="bg-[#DC2626]/15 px-0.5 font-semibold text-[#DC2626]"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        ),
      )}
    </>
  );
}
