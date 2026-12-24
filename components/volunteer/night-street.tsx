import { cn } from "@/lib/utils";

/** [x, width, height, window columns]. Flat roofs, as our streets have. */
const FAR = [[-20, 150], [150, 120], [300, 170], [500, 130], [660, 175], [860, 140], [1030, 190]] as const;
const FAR_TOP = [120, 92, 134, 104, 128, 96, 118];
const NEAR: [number, number, number, number][] = [
  [0, 130, 96, 3],
  [142, 108, 132, 3],
  [262, 146, 84, 4],
  [420, 104, 122, 3],
  [536, 132, 98, 3],
  [680, 112, 140, 3],
  [804, 150, 90, 4],
  [966, 106, 126, 3],
  [1084, 130, 100, 3],
];
const H = 200;
/** Clear of the roofs. */
const STARS = [[40, 30], [118, 12], [196, 40], [268, 14], [330, 34], [402, 10], [452, 38], [540, 14], [640, 22], [724, 12], [782, 40], [846, 16], [930, 32], [1004, 10], [1086, 36], [1160, 14]] as const;

/**
 * Which window each way of helping lights up: [building, column, row]. Written out in
 * full because Tailwind only keeps class names it can read. All are near the middle, so a
 * phone, which sees only that part of the street, has them too.
 */
const LIGHTS: { at: [number, number, number]; on: string }[] = [
  { at: [5, 1, 1], on: "group-has-[[data-way=spread]:is(:hover,:focus-visible)]:opacity-100" },
  { at: [3, 1, 2], on: "group-has-[[data-way=setup]:is(:hover,:focus-visible)]:opacity-100" },
  { at: [4, 2, 0], on: "group-has-[[data-way=guidance]:is(:hover,:focus-visible)]:opacity-100" },
  { at: [5, 2, 3], on: "group-has-[[data-way=content]:is(:hover,:focus-visible)]:opacity-100" },
  { at: [3, 0, 0], on: "group-has-[[data-way=tech]:is(:hover,:focus-visible)]:opacity-100" },
  { at: [6, 0, 1], on: "group-has-[[data-way=other]:is(:hover,:focus-visible)]:opacity-100" },
];
/** The one already awake. */
const AWAKE: [number, number, number] = [4, 1, 1];

function windowAt([b, col, row]: [number, number, number]) {
  const [x, w, h, cols] = NEAR[b];
  const gap = w / cols;
  return { x: x + gap * col + gap / 2 - 8, y: H - h + 16 + row * 30 };
}

/** A street asleep, with one window still lit. A picture only: the words beside it say it all. */
export function NightStreet({ className }: { className?: string }) {
  const awake = windowAt(AWAKE);
  return (
    <svg aria-hidden viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice" className={cn("block w-full", className)}>
      <defs>
        <radialGradient id="window-glow">
          <stop offset="0" stopColor="#a7ead5" stopOpacity=".55" />
          <stop offset="1" stopColor="#a7ead5" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g fill="#fff">
        {STARS.map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 3 ? 1.1 : 1.7} fillOpacity={i % 3 ? 0.4 : 0.75} />
        ))}
      </g>
      <g className="fill-teal-700">
        {FAR.map(([x, w], i) => (
          <rect key={x} x={x} y={H - FAR_TOP[i] - 32} width={w} height={H} />
        ))}
        {/* A mosque, above the roofs. */}
        <path d="M494 200V52h-5v-7h5V24l6-14 6 14v21h5v7h-5v148z" />
        <path d="M536 200V88q-5-38 52-62 57 24 52 62v112zM586.500 8h3v22h-3z" />
      </g>
      <g className="fill-brand-950">
        {NEAR.map(([x, w, h], i) => (
          <g key={x}>
            <rect x={x} y={H - h} width={w} height={h} />
            {/* A water tank, or a dish, on some roofs. */}
            {i % 3 === 0 && <rect x={x + w - 34} y={H - h - 13} width={20} height={13} rx={3} />}
            {i % 3 === 1 && <path d={`M${x + 20} ${H - h}v-9m-9-6a11 11 0 0 0 15 9`} className="fill-none stroke-brand-950" strokeWidth={3} />}
          </g>
        ))}
      </g>
      <g fill="#fff" fillOpacity=".07">
        {NEAR.flatMap(([, , h, cols], b) =>
          Array.from({ length: cols * Math.floor((h - 12) / 30) }, (_, i) => {
            const { x, y } = windowAt([b, i % cols, Math.floor(i / cols)]);
            return <rect key={`${b}-${i}`} x={x} y={y} width={16} height={18} rx={2} />;
          }),
        )}
      </g>
      <g className="motion-safe:animate-lamp">
        <circle cx={awake.x + 8} cy={awake.y + 9} r={58} fill="url(#window-glow)" />
        <rect x={awake.x} y={awake.y} width={16} height={18} rx={2} fill="#a7ead5" />
      </g>
      {LIGHTS.map(({ at, on }) => {
        const { x, y } = windowAt(at);
        return (
          <g key={on} className={cn("opacity-0 transition-opacity duration-500", on)}>
            <circle cx={x + 8} cy={y + 9} r={46} fill="url(#window-glow)" />
            <rect x={x} y={y} width={16} height={18} rx={2} fill="#a7ead5" />
          </g>
        );
      })}
    </svg>
  );
}
