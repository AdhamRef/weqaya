import { cn } from "@/lib/utils";

const H = 330;
/** [x, width, height, windows across]. Flat roofs, as our streets have. */
const NEAR: [number, number, number, number][] = [
  [0, 150, 170, 4],
  [165, 120, 230, 3],
  [300, 170, 150, 4],
  [486, 120, 214, 3],
  [622, 150, 176, 4],
  [788, 124, 250, 3],
  [928, 176, 160, 5],
  [1120, 122, 222, 3],
  [1258, 182, 184, 5],
];
const FAR: [number, number, number][] = [
  [-20, 180, 236],
  [150, 160, 196],
  [330, 150, 256],
  [640, 170, 242],
  [830, 190, 180],
  [1040, 150, 236],
  [1200, 260, 206],
];
/** The windows that light up, in order: [building, across, down]. */
const LIT: [number, number, number][] = [
  [4, 2, 1],
  [7, 1, 3],
  [1, 1, 2],
  [5, 0, 1],
  [8, 3, 1],
  [2, 2, 1],
  [6, 1, 2],
  [3, 2, 3],
];

function at([b, col, row]: [number, number, number]) {
  const [x, w, h, cols] = NEAR[b];
  const gap = w / cols;
  return { x: +(x + gap * col + gap / 2 - 9).toFixed(1), y: H - h + 20 + row * 38 };
}

/** Every dark window, as one shape. */
const DARK = NEAR.flatMap(([, , h, cols], b) =>
  Array.from({ length: cols * Math.floor((h - 18) / 38) }, (_, i) => {
    const { x, y } = at([b, i % cols, Math.floor(i / cols)]);
    return `M${x} ${y}h18v22h-18z`;
  }),
).join("");

const MOSQUE = "M919 334V70h-6v-9h6V22l9-22 9 22v39h6v9h-6v264zM959 334V126q-6-56 74-88 80 32 74 88v208zM1031 14h4v28h-4z";

/**
 * Our street. At night its windows light one after another, as homes are protected; at
 * dawn the same roofs stand against the light. A picture only.
 */
export function City({ dawn = false, className }: { dawn?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox={`0 0 1440 ${H}`} preserveAspectRatio="xMidYMax slice" className={cn("block w-full", className)}>
      <defs>
        <radialGradient id="city-glow">
          <stop offset="0" stopColor="#a7ead5" stopOpacity=".5" />
          <stop offset="1" stopColor="#a7ead5" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className={dawn ? "fill-teal-600/55" : "fill-teal-800"}>
        {FAR.map(([x, w, h]) => (
          <rect key={x} x={x} y={H - h} width={w} height={h} />
        ))}
        <path d={MOSQUE} />
      </g>
      <g className={dawn ? "fill-brand-900" : "fill-brand-950"}>
        {NEAR.map(([x, w, h], i) => (
          <g key={x}>
            <rect x={x} y={H - h} width={w} height={h + 2} />
            {i % 3 === 0 && <rect x={x + w - 44} y={H - h - 17} width={26} height={17} rx={3} />}
          </g>
        ))}
      </g>
      <path d={DARK} fill="#fff" fillOpacity={dawn ? 0.09 : 0.06} />
      {LIT.map((lit, i) => {
        const { x, y } = at(lit);
        return (
          <g key={i} className={dawn ? undefined : "city-window"} style={{ animationDelay: `${0.8 + i * 0.7}s` }}>
            {!dawn && <circle cx={x + 9} cy={y + 11} r={60} fill="url(#city-glow)" />}
            <rect x={x} y={y} width={18} height={22} rx={2} className="fill-mint-200" />
          </g>
        );
      })}
    </svg>
  );
}
