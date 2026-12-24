import { useId } from "react";
import { cn } from "@/lib/utils";

/** What the shield's face says. The app draws the same faces (ui/components/Mascot.kt). */
export type Mood = "wink" | "happy" | "sleep" | "worried";

/** The first is the logo's own rim, sampled from weqaya_logo.png. */
const BRAND: [string, string, string] = ["#76d1bb", "#56989d", "#2e5077"];
const RIM: Record<Mood, [string, string, string]> = {
  wink: BRAND,
  happy: BRAND,
  sleep: ["#c6d2e0", "#a3b1c6", "#7c8ca6"],
  worried: ["#fcd34d", "#fbbf24", "#f59e0b"],
};

const INK = "var(--color-brand-500)";
const LEFT = 241;
const RIGHT = 484;

/**
 * The logo itself, alive. The drawing is the logo's: white shield, mint-to-navy rim, one
 * eye, a wink and a smile. Only movement is added: it floats, breathes, blinks, looks at
 * the pointer (shield-eyes.tsx), and now and then opens the winking eye. It sleeps before
 * protection starts and worries when something needs a look. Decorative: say the state in
 * words beside it.
 */
export function ShieldFace({ mood, className }: { mood: Mood; className?: string }) {
  const id = useId();
  const [a, b, c] = RIM[mood];
  const awake = mood !== "sleep";
  // Two on one page never blink together.
  const offset = { animationDelay: `-${([...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 42) / 10}s` };
  return (
    <svg viewBox="0 0 728 820" className={cn("shield overflow-visible", className)} data-shield={awake || undefined} aria-hidden>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="40" y1="80" x2="640" y2="720">
          <stop stopColor={a} />
          <stop offset=".5" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <g className="shield-float" style={offset}>
        <g className="shield-body" style={offset}>
          <path
            fill={`url(#${id})`}
            d="M364 4C280 4 230 92 20 130Q5 133 5 150C5 480 130 700 364 816 598 700 723 480 723 150Q723 133 708 130C498 92 448 4 364 4Z"
          />
          <path fill="#fff" d="M364 57C306 57 250 132 59 176 62 450 176 650 364 756 552 650 666 450 669 176 478 132 422 57 364 57Z" />

          {awake && <Eye x={LEFT} offset={offset} low={mood === "worried"} />}
          {(mood === "happy" || mood === "worried") && <Eye x={RIGHT} offset={offset} low={mood === "worried"} />}
          {mood === "wink" && (
            <g className="shield-peek" style={offset}>
              <Eye x={RIGHT} offset={offset} />
            </g>
          )}

          <g fill="none" stroke={INK} strokeWidth="27" strokeLinecap="round" strokeLinejoin="round">
            {mood === "wink" && <path className="shield-wink" style={offset} d="M425 338C459 307 503 307 537 338" />}
            {(mood === "wink" || mood === "happy") && <path d="M285 475C317 531 411 531 443 475" />}
            {mood === "sleep" && <path d="M190 330Q241 390 292 330M436 330Q487 390 538 330M330 490Q364 508 398 490" />}
            {mood === "worried" && <path d="M180 256Q225 230 276 220M548 256Q503 230 452 220M296 524Q364 464 432 524" />}
          </g>
        </g>
      </g>
    </svg>
  );
}

function Eye({ x, offset, low }: { x: number; offset: React.CSSProperties; low?: boolean }) {
  const y = low ? 353 : 335;
  return (
    <g className="shield-look">
      <g className="shield-eye" style={offset}>
        <ellipse cx={x} cy={y} rx="67" ry="76" fill={INK} />
        <circle cx={x - 35} cy={y - 31} r="27" fill="#fff" />
      </g>
    </g>
  );
}
