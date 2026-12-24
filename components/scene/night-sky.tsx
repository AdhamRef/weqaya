import { Stars } from "@/components/scene/stars";
import { cn } from "@/lib/utils";

/** [left %, top %, size in px, seconds for one slow shine, seconds before the first]. */
export type Glint = [number, number, number, number, number];

/** A few brighter stars that shine slowly. Place them clear of any words. */
function Glints({ stars }: { stars: Glint[] }) {
  return stars.map(([x, y, size, every, wait]) => (
    <svg
      key={`${x}-${y}`}
      viewBox="-12 -12 24 24"
      width={size}
      height={size}
      className="sky-glint absolute"
      style={{ left: `${x}%`, top: `${y}%`, animationDuration: `${every}s`, animationDelay: `${wait}s` }}
    >
      <circle r="6" fill="#d2f5e9" fillOpacity=".16" />
      <path d="M0-11C.6-2.2 2.2-.6 11 0 2.2.6.6 2.2 0 11-.6 2.2-2.200.6-11 0-2.200-.6-.6-2.200 0-11Z" fill="#fff" />
    </svg>
  ));
}

/** The night: small sharp stars, and a few that shine. */
export function NightSky({ count, openTop, glints = [], className }: { count: number; openTop?: number; glints?: Glint[]; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <Stars count={count} openTop={openTop} className="inset-0 size-full" />
      <div className="hidden lg:contents">
        <Glints stars={glints} />
      </div>
    </div>
  );
}

const NEAR_MOON: Glint[] = [
  [122, 2, 11, 5, 0],
  [150, 62, 8, 6.5, 2],
  [-14, 88, 9, 7, 1],
  [215, -14, 9, 5.5, 3],
  [185, 34, 7, 6, 1.5],
];

/** The crescent and the stars beside it. It sinks slowly as the reader moves through the night. */
export function Moon({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("moon pointer-events-none absolute aspect-square", className)}>
      <div className="absolute -inset-[60%] rounded-full bg-[radial-gradient(closest-side,rgb(167_234_213/0.16),transparent)]" />
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id="moon-light" x1="1" y1="1" x2=".3" y2="0">
            <stop stopColor="#fff" />
            <stop offset="1" stopColor="#c9f1e3" />
          </linearGradient>
          <mask id="moon-crescent">
            <circle cx="50" cy="50" r="46" fill="#fff" />
            <circle cx="33" cy="41" r="42" fill="#000" />
          </mask>
        </defs>
        <circle cx="50" cy="50" r="46" fill="url(#moon-light)" mask="url(#moon-crescent)" />
      </svg>
      <Glints stars={NEAR_MOON} />
    </div>
  );
}
