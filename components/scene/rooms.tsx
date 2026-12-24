/**
 * The night's pictures: one home, hour by hour. No people are drawn; their things say who
 * is there. Decorative: the words beside each picture tell the story.
 */
const c = (name: string) => `var(--color-${name})`;
const NIGHT = c("brand-950");
const WALL = "#12263a";
const WOOD = "#24405a";
const CLOTH = "#2f5068";
const LIGHT = c("mint-200");

function Frame({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <svg aria-hidden viewBox="0 0 560 420" className="block h-auto w-full rounded-4xl">
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor="#a7ead5" stopOpacity=".55" />
          <stop offset=".5" stopColor="#4ca0a8" stopOpacity=".2" />
          <stop offset="1" stopColor="#4ca0a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {children}
    </svg>
  );
}

const SHIELD = "M0-15C-4-15-6-11-15-9-15 3-9 11 0 16 9 11 15 3 15-9 6-11 4-15 0-15Z";
function Guard({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d={SHIELD} fill="#fff" stroke={c("mint-400")} strokeWidth="3" />
      <path d="M-6 0l4 5 8-9" fill="none" stroke={c("teal-600")} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Window({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="118" height="138" rx="4" fill="#1d3d56" />
      <path d="M60 34a25 25 0 1 1-18 40 21 21 0 0 0 18-40z" fill={c("mint-100")} />
      <circle cx="24" cy="28" r="1.6" fill="#fff" />
      <circle cx="98" cy="20" r="1.2" fill="#fff" />
      <path d="M59 0v138M0 69h118" stroke={WALL} strokeWidth="7" />
    </g>
  );
}

/** Evening: a desk, a lamp, an open book, and a phone with its guard. */
export function StudyRoom() {
  return (
    <Frame id="room-study">
      <rect width="560" height="420" fill={WALL} />
      <Window x={62} y={62} />
      <g fill={WOOD}>
        <rect x="336" y="104" width="158" height="9" rx="3" />
        <path d="M350 58h16v46h-16zM394 66h20v38h-20zM442 72l15-5 13 34-15 5z" />
      </g>
      <path d="M370 50h20v54h-20zM418 60h14v44h-14z" fill={CLOTH} />
      <circle cx="236" cy="262" r="196" fill="url(#room-study)" />
      <rect y="366" width="560" height="54" fill={NIGHT} />
      {/* The lamp */}
      <path d="M156 304v-74l44-48" fill="none" stroke={c("teal-500")} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M182 176l42-22 34 46-74 16z" fill={c("teal-400")} />
      <ellipse cx="221" cy="210" rx="33" ry="8" fill={LIGHT} transform="rotate(-13 221 210)" />
      <rect x="128" y="298" width="58" height="10" rx="5" fill={c("teal-500")} />
      {/* The desk */}
      <path d="M70 308h424v16H70zM92 324h16v58H92zM456 324h16v58h-16z" fill={WOOD} />
      {/* The book */}
      <path d="M214 306c18-16 44-16 60-4 16-12 42-12 60 4l-8-30c-16-10-38-10-52 2-14-12-36-12-52-2z" fill={c("mint-50")} />
      <path d="M274 278v24M230 286c12-5 24-5 34 1M232 294c12-5 23-5 32 1M284 287c10-6 22-6 34-1M284 295c10-6 21-6 32-1" fill="none" stroke={c("teal-300")} strokeWidth="2.4" strokeLinecap="round" />
      {/* The phone */}
      <rect x="378" y="226" width="50" height="82" rx="9" fill={NIGHT} transform="rotate(6 403 267)" />
      <rect x="383" y="232" width="40" height="70" rx="5" fill={c("teal-700")} transform="rotate(6 403 267)" />
      <Guard x={403} y={266} scale={0.92} />
    </Frame>
  );
}

/** The home asleep: four rooms, every screen guarded. */
export function SleepingHouse() {
  const bed = "M18 108V62a8 8 0 0 1 8-8h6a8 8 0 0 1 8 8v18h108q14 0 14 14v14zM48 77q0-13 13-13h20q13 0 13 13z";
  const rooms: { x: number; y: number; art: React.ReactNode; guard: [number, number] }[] = [
    { x: 62, y: 74, art: <path d={`${bed}M172 98h34v10h-34z`} />, guard: [189, 78] },
    { x: 286, y: 74, art: <path d={`${bed}M172 98h34v10h-34z`} />, guard: [189, 78] },
    { x: 62, y: 230, art: <path d="M14 108V80q0-9 9-9t9 9v8h72v-8q0-9 9-9t9 9v28zM34 84V66q0-9 9-9h52q9 0 9 9v18zM144 92h58v16h-58z" />, guard: [173, 68] },
    { x: 286, y: 230, art: <path d="M18 108V72h104v36h-8V80H26v28zM52 72V46h36v26zM140 108V82h32v26zM144 82V54h24v28z" />, guard: [194, 86] },
  ];
  return (
    <Frame id="room-house">
      <clipPath id="room-walls">
        <rect width="212" height="144" rx="5" />
      </clipPath>
      <rect width="560" height="420" fill="#17334a" />
      <circle cx="280" cy="210" r="280" fill="url(#room-house)" opacity=".5" />
      <path d="M452 42a19 19 0 1 1-14 30 16 16 0 0 0 14-30z" fill={c("mint-100")} />
      <rect y="380" width="560" height="40" fill={NIGHT} />
      <path d="M42 40h476v20H42zM50 60h460v326H50zM86 22h44v18H86z" fill={NIGHT} />
      {rooms.map((r) => (
        <g key={`${r.x}-${r.y}`} transform={`translate(${r.x} ${r.y})`} clipPath="url(#room-walls)">
          <rect width="212" height="144" rx="5" fill="#1b3650" />
          <circle cx={r.guard[0]} cy={r.guard[1]} r="62" fill="url(#room-house)" />
          <g transform="translate(0 34)" fill="#34587a">{r.art}</g>
          <Guard x={r.guard[0]} y={r.guard[1] + 24} scale={0.95} />
        </g>
      ))}
    </Frame>
  );
}

/** Two in the morning: a made bed, and one screen still awake. */
export function NightRoom() {
  return (
    <Frame id="room-night">
      <rect width="560" height="420" fill={WALL} />
      <Window x={64} y={64} />
      <path d="M34 50h30q14 86-16 184H34zM212 50h-30q-14 86 16 184h14z" fill="#1a3248" />
      <circle cx="446" cy="262" r="200" fill="url(#room-night)" className="screen-glow" />
      <rect y="356" width="560" height="64" fill={NIGHT} />
      <path d="M42 368V238q0-15 15-15h9q15 0 15 15v42h270q37 0 37 37v51h-17v-22H59v22z" fill={WOOD} />
      <path d="M98 280q0-28 28-28h48q28 0 28 28z" fill="#3a5f7a" />
      <path d="M204 280q34-34 142-24 42 4 42 38v24H204z" fill={CLOTH} />
      <path d="M404 296h92v15h-9v54h-11v-54h-52v54h-11v-54h-9z" fill={WOOD} />
      <rect x="418" y="283" width="60" height="10" rx="4" fill={LIGHT} />
    </Frame>
  );
}

/** Dawn over the mosque. The light rises as the picture comes into view. */
export function DawnRoom() {
  return (
    <svg aria-hidden viewBox="0 0 560 420" className="block h-auto w-full rounded-4xl">
      <defs>
        <linearGradient id="room-dawn" x2="0" y2="1">
          <stop stopColor="#4a939a" />
          <stop offset=".55" stopColor="#a7dcd0" />
          <stop offset="1" stopColor="#f3fbf8" />
        </linearGradient>
        <clipPath id="room-arch">
          <path d="M96 420V192Q96 64 280 26q184 38 184 166v228z" />
        </clipPath>
      </defs>
      <rect width="560" height="420" fill={c("mint-50")} />
      <g clipPath="url(#room-arch)">
        <rect width="560" height="420" fill="url(#room-dawn)" />
        <g className="dawn-sun">
          <circle cx="312" cy="276" r="104" fill="#fff" fillOpacity=".45" />
          <circle cx="312" cy="276" r="62" fill="#fff" fillOpacity=".9" />
        </g>
        <path d="M180 420V196h-6v-9h6v-44l10-24 10 24v44h6v9h-6v224zM234 420V306q-8-62 80-96 88 34 80 96v114zM311 178h6v32h-6z" fill={c("teal-800")} />
        <path d="M96 352h78v68H96zM394 330h70v90h-70z" fill={c("brand-800")} />
        <path d="M150 118q9-9 17 0 8-9 17 0M372 96q8-8 15 0 7-8 15 0M404 128q7-7 13 0 6-7 13 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path d="M96 420V192Q96 64 280 26q184 38 184 166v228" fill="none" stroke="#fff" strokeWidth="16" />
      <rect y="394" width="560" height="26" fill="#fff" />
    </svg>
  );
}
