import { cn } from "@/lib/utils";

/** A calm 1–5 rating shown as filled segments. */
export function RatingBar({
  label,
  value,
  max = 5,
}: {
  label: string;
  value: number;
  max?: number;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="font-bold text-ink-600">{label}</span>
        <span className="font-latin font-bold text-brand-600">
          {value}
          <span className="text-ink-300">/{max}</span>
        </span>
      </div>
      <div className="mt-2 flex gap-1.5" aria-hidden>
        {Array.from({ length: max }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-2 flex-1 rounded-full transition-colors",
              i < value
                ? "bg-linear-to-l from-mint-300 to-teal-400"
                : "bg-ink-100",
            )}
          />
        ))}
      </div>
    </div>
  );
}
