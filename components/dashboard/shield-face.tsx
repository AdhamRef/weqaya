import { useId } from "react";

/** What the shield's face says. The app draws the same faces (ui/components/Mascot.kt). */
export type Mood = "wink" | "happy" | "sleep" | "worried";

const RIM: Record<Mood, [string, string, string]> = {
  wink: ["#76d1bb", "#4ca0a8", "#567aae"],
  happy: ["#76d1bb", "#4ca0a8", "#567aae"],
  sleep: ["#c6d2e0", "#a3b1c6", "#7c8ca6"],
  worried: ["#fcd34d", "#fbbf24", "#f59e0b"],
};

/**
 * The logo's shield, alive: it winks when protection works, sleeps before it starts
 * and worries when something needs a look. Decorative: say the state in words beside it.
 */
export function ShieldFace({ mood, className }: { mood: Mood; className?: string }) {
  const id = useId();
  const [a, b, c] = RIM[mood];
  return (
    <svg viewBox="0 0 728 820" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="40" y1="80" x2="640" y2="720">
          <stop stopColor={a} />
          <stop offset=".5" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${id})`}
        d="M364 4C280 4 230 92 20 130Q5 133 5 150C5 480 130 700 364 816 598 700 723 480 723 150Q723 133 708 130C498 92 448 4 364 4Z"
      />
      <path fill="#fff" d="M364 57C306 57 250 132 59 176 62 450 176 650 364 756 552 650 666 450 669 176 478 132 422 57 364 57Z" />
      <g fill="none" stroke="var(--color-brand-500)" strokeWidth="27" strokeLinecap="round" strokeLinejoin="round">
        {mood === "wink" && <path d="M425 338Q481 268 537 338M285 474Q364 556 443 474" />}
        {mood === "happy" && <path d="M285 474Q364 556 443 474" />}
        {mood === "sleep" && <path d="M190 330Q241 390 292 330M436 330Q487 390 538 330M330 490Q364 508 398 490" />}
        {mood === "worried" && <path d="M180 262Q225 236 276 226M548 262Q503 236 452 226M296 520Q364 460 432 520" />}
      </g>
      {mood !== "sleep" && <Eye x={241} y={mood === "worried" ? 355 : 335} />}
      {(mood === "happy" || mood === "worried") && <Eye x={487} y={mood === "worried" ? 355 : 335} />}
    </svg>
  );
}

function Eye({ x, y }: { x: number; y: number }) {
  return (
    <>
      <ellipse cx={x} cy={y} rx="65" ry="74" fill="var(--color-brand-500)" />
      <circle cx={x - 30} cy={y - 32} r="25" fill="#fff" />
    </>
  );
}
