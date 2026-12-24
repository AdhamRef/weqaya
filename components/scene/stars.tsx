import { cn } from "@/lib/utils";

/** Always the same sky: a seeded draw, so the server and the browser agree. */
function draw(count: number, openTop: number) {
  let seed = 23;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => {
    const bright = next() ** 3;
    const x = +(next() * 100).toFixed(2);
    const y = +(next() * 100).toFixed(2);
    // Words sit between the margins, and beside an Arabic letter a bright star reads as its dot.
    const words = x > 8 && x < 92 && y > openTop;
    return { x, y, r: words ? 0.5 : +(0.6 + bright * 0.7).toFixed(2), o: words ? 0.22 : +(0.45 + bright * 0.5).toFixed(2) };
  });
}

/**
 * Tiny, sharp stars. They are placed by percentage and never scaled, so they stay the same
 * small size on every screen. [openTop]: how far down (%) the sky holds no words. Brighter ones are placed by hand (scene/night-sky.tsx).
 */
export function Stars({ count = 30, openTop = 0, className }: { count?: number; openTop?: number; className?: string }) {
  return (
    <svg aria-hidden className={cn("pointer-events-none absolute", className)}>
      {draw(count, openTop).map((s, i) => (
        <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="#fff" fillOpacity={s.o} />
      ))}
    </svg>
  );
}
