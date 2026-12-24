import { cn } from "@/lib/utils";

/** A strip of the night sky for small places. A whole page's sky is scene/night-sky.tsx. */
export function Stars({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute bg-[url(/scene/sky.webp)] bg-[length:max(100%,75rem)_auto] bg-top mask-[linear-gradient(#000_45%,transparent)]",
        className,
      )}
    />
  );
}
