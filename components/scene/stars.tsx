import { cn } from "@/lib/utils";

/** Always the same sky: a seeded draw, so the server and the browser agree. */
const STARS = (() => {
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 70 }, () => {
    const size = next();
    return { x: Math.round(next() * 700), y: Math.round(next() * 520), r: +(0.5 + size * size * 1.4).toFixed(2), o: +(0.2 + size * 0.6).toFixed(2) };
  });
})();

/**
 * Small, quiet stars. Keep them away from words: on Arabic letters a star reads as a dot.
 */
export function Stars({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 700 520" preserveAspectRatio="xMidYMin slice" className={cn("pointer-events-none absolute", className)}>
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" fillOpacity={s.o} />
      ))}
    </svg>
  );
}
