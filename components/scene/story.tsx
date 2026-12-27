/**
 * The home page's story, «a door closed in the name of Allah», in four pictures. No people
 * are drawn: big slippers beside small ones, a coat over a school bag, a heart carved in a door. Decorative:
 * the words beside each picture tell the story.
 */
const c = (name: string) => `var(--color-${name})`;
/** Lamp light, warmer than the brand so the home feels lived in. Never a strong yellow. */
const GLOW = "#ffe9d0";

const SHIELD = "M0-15C-4-15-6-11-15-9-15 3-9 11 0 16 9 11 15 3 15-9 6-11 4-15 0-15Z";
function Guard({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d={SHIELD} fill="#fff" stroke={c("mint-400")} strokeWidth="3" />
      <path d="M-6 0l4 5 8-9" fill="none" stroke={c("teal-600")} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** One pair of slippers, seen from above. */
function Slippers({ x, y, scale = 1, sole, strap }: { x: number; y: number; scale?: number; sole: string; strap: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale} ${scale * 0.62})`}>
      {[-15, 15].map((dx) => (
        <g key={dx} transform={`translate(${dx} 0) rotate(${dx / 3})`}>
          <path d="M0-32c12 0 14 12 12 27C10 8 12 14 11 24 10 34-10 34-11 24-12 14-10 8-12-5-14-20-12-32 0-32z" fill={sole} />
          <path d="M-13-10q13-13 26 0l-1 12q-12-10-24 0z" fill={strap} />
        </g>
      ))}
    </g>
  );
}

/** Prayer beads, laid along a path. */
function Beads({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={c("teal-300")} strokeWidth="1.5" />
      <path d={d} stroke={c("mint-100")} strokeWidth="7" strokeDasharray="0 9.5" />
    </g>
  );
}

/** From the child's bed: the hall is still lit, and the front door is already closed. */
export function LastAwake() {
  return (
    <svg aria-hidden viewBox="0 0 560 460" className="block h-auto w-full rounded-4xl">
      <defs>
        <linearGradient id="la-wall" x2="0" y2="1">
          <stop stopColor="#1a3650" />
          <stop offset="1" stopColor="#10243a" />
        </linearGradient>
        <linearGradient id="la-hall" x2="0" y2="1">
          <stop stopColor="#d8b394" />
          <stop offset="1" stopColor="#fbe6cd" />
        </linearGradient>
        <linearGradient id="la-spill" x2="0" y2="1">
          <stop stopColor={GLOW} stopOpacity=".85" />
          <stop offset="1" stopColor={GLOW} stopOpacity=".08" />
        </linearGradient>
        <radialGradient id="la-glow">
          <stop stopColor={GLOW} stopOpacity=".5" />
          <stop offset=".45" stopColor="#e9c3a0" stopOpacity=".16" />
          <stop offset="1" stopColor="#e9c3a0" stopOpacity="0" />
        </radialGradient>
        <clipPath id="la-door">
          <rect x="312" y="66" width="150" height="284" />
        </clipPath>
      </defs>
      <rect width="560" height="460" fill="url(#la-wall)" />
      <rect y="350" width="560" height="110" fill={c("brand-950")} />
      <circle cx="387" cy="220" r="270" fill="url(#la-glow)" className="screen-glow" />

      {/* Our window, and the night outside */}
      <rect x="70" y="74" width="126" height="132" rx="5" fill="#1d4260" />
      <path d="M152 100a26 26 0 1 1-26 42 22 22 0 0 0 26-42z" fill={c("mint-100")} />
      <circle cx="98" cy="98" r="1.6" fill="#fff" />
      <circle cx="176" cy="172" r="1.3" fill="#fff" />
      <circle cx="92" cy="180" r="1.1" fill="#fff" />
      <path d="M133 74v132M70 140h126" stroke="#152d44" strokeWidth="7" />
      <path d="M56 62h154" stroke="#2c4d6b" strokeWidth="6" strokeLinecap="round" />
      <path d="M62 66h30q2 80-22 158H58zM204 66h-26q0 80 22 158h12z" fill="#23435f" />

      {/* The hall */}
      <g clipPath="url(#la-door)">
        <rect x="312" y="66" width="150" height="284" fill="url(#la-hall)" />
        <path d="M312 318h150v32H312z" fill="#e3bd9b" />
        {/* The front door, closed for the night, and Bismillah above it */}
        <g transform="translate(8 0)">
          <rect x="352" y="140" width="88" height="180" rx="3" fill={c("teal-700")} />
          <path d="M363 153h28v62h-28zM401 153h28v62h-28zM363 229h28v78h-28zM401 229h28v78h-28z" fill={c("teal-800")} />
          <rect x="358" y="92" width="76" height="34" rx="4" fill="#fff8ee" stroke={c("teal-700")} strokeWidth="3" />
          <text x="396" y="116" textAnchor="middle" fontSize="19" fontWeight="700" fill={c("teal-800")} className="font-quran">
            بسم الله
          </text>
          <path d="M428 218h26" stroke={GLOW} strokeWidth="7" strokeLinecap="round" />
          <circle cx="431" cy="238" r="5" fill={GLOW} />
        </g>
        {/* His coat on its hook, and a small school bag under it */}
        <path d="M335 150v12" stroke={c("teal-800")} strokeWidth="4" strokeLinecap="round" />
        <path d="M335 160q9 0 11 7l7 5q4 3 3 12l-5 80h-32l-5-80q-1-9 3-12l7-5q2-7 11-7z" fill="#4d7f95" />
        <path d="M335 176v86M326 167l9 11 9-11" fill="none" stroke="#33607a" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M322 320v-20q0-13 13-13t13 13v20q0 3-3 3h-20q-3 0-3-3z" fill={c("mint-400")} />
        <path d="M327 323v-12q0-3 3-3h10q3 0 3 3v12zM330 287q0-6 5-6t5 6" fill="none" stroke={c("mint-700")} strokeWidth="2.5" />
      </g>
      <path d="M307 350V61h160v289" fill="none" stroke="#2b4d6c" strokeWidth="11" />

      {/* The light on our floor */}
      <path d="M312 350h150l66 110H214z" fill="url(#la-spill)" />
      <Slippers x={392} y={374} scale={0.86} sole="#3a5670" strap={c("brand-900")} />

      {/* The small bed we listen from */}
      <path d="M0 460V286q0-15 15-15h10q15 0 15 15v174z" fill="#2f5374" />
      <path d="M40 372h150q44 2 48 44v44H40z" fill="#3f7f8c" />
      <path d="M40 366q0-31 31-31h44q31 0 31 31v8H40z" fill="#e4f3f1" />
      <path d="M118 374q32-20 74-10 40 10 46 52-18 14-48 12-46-2-72-54z" fill="#5a9ea6" />
      <path d="M130 384q28 38 104 38" fill="none" stroke="#e4f3f1" strokeWidth="6" strokeLinecap="round" />
      <Slippers x={286} y={428} scale={0.62} sole={c("mint-200")} strap={c("teal-500")} />
    </svg>
  );
}

/** The phone is a door too: it opens on the whole world, its good and what we don't want in. */
export function PocketDoor() {
  return (
    <svg aria-hidden viewBox="0 0 560 460" className="block h-auto w-full rounded-4xl">
      <defs>
        <linearGradient id="pd-wall" x2="0" y2="1">
          <stop stopColor="#122a42" />
          <stop offset="1" stopColor="#1b3b52" />
        </linearGradient>
        <linearGradient id="pd-world" x2="0" y2="1">
          <stop stopColor="#8fd8cf" />
          <stop offset=".6" stopColor="#d8f5ea" />
          <stop offset="1" stopColor={GLOW} />
        </linearGradient>
        <linearGradient id="pd-spill" x2="0" y2="1">
          <stop stopColor="#d8f5ea" stopOpacity=".6" />
          <stop offset="1" stopColor="#d8f5ea" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="pd-glow">
          <stop stopColor="#a7ead5" stopOpacity=".5" />
          <stop offset=".5" stopColor="#5fb0b0" stopOpacity=".16" />
          <stop offset="1" stopColor="#5fb0b0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="560" height="460" fill="url(#pd-wall)" />
      <circle cx="280" cy="210" r="260" fill="url(#pd-glow)" className="screen-glow" />
      <path d="M0 384h560v76H0z" fill="#22415a" />
      <path d="M0 384h560v7H0z" fill="#315876" />

      {/* The good that comes through it */}
      <g fill="none" stroke={c("mint-200")} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M112 104q17-11 34 0 17-11 34 0v42q-17-11-34 0-17-11-34 0zM146 104v42" />
        <path d="M406 82h58q9 0 9 9v31q0 9-9 9h-31l-16 14v-14h-11q-9 0-9-9V91q0-9 9-9z" />
        <path d="M120 268l25-13 25 13-25 13zM131 275v16q14 9 28 0v-16" />
      </g>
      <path d="M452 270c-22-15-29-25-29-36 0-16 21-20 29-6 8-14 29-10 29 6 0 11-7 21-29 36z" fill={GLOW} />

      {/* The phone */}
      <rect x="194" y="38" width="172" height="352" rx="28" fill={c("brand-950")} stroke="#4b7390" strokeWidth="3" />
      <rect x="204" y="48" width="152" height="332" rx="20" fill="#173550" />
      <path d="M226 380V160q0-56 54-72 54 16 54 72v220z" fill="url(#pd-world)" />
      <circle cx="292" cy="206" r="26" fill="#fff" fillOpacity=".85" />
      <path d="M226 318q34-34 62-10 26-30 46-8v80H226z" fill="#7cc5b6" />
      <path d="M226 346q44-22 108 6v28H226z" fill="#4ca092" />
      {/* Its door, still open */}
      <path d="M226 380V160q0-46 34-66v286l-10 0z" fill={c("teal-700")} />
      <path d="M234 370V170q1-28 18-46v246z" fill={c("teal-800")} />
      <circle cx="253" cy="250" r="4.5" fill={GLOW} />
      <path d="M226 380V160q0-56 54-72 54 16 54 72v220" fill="none" stroke="#e6f6f1" strokeWidth="6" />
      <path d="M262 390h74l66 70H226z" fill="url(#pd-spill)" />
      <Beads d="M58 424q34-30 74-10 34 18 60-2" />
    </svg>
  );
}

/** The night shelf: every phone in the home, big and small, each with its door closed. */
export function NightShelf() {
  return (
    <svg aria-hidden viewBox="0 0 560 500" className="block h-auto w-full rounded-4xl">
      <defs>
        <linearGradient id="ns-wall" x2="0" y2="1">
          <stop stopColor="#1c4155" />
          <stop offset="1" stopColor="#2a5f68" />
        </linearGradient>
        <radialGradient id="ns-glow">
          <stop stopColor={GLOW} stopOpacity=".55" />
          <stop offset=".45" stopColor="#cfe9d9" stopOpacity=".18" />
          <stop offset="1" stopColor="#cfe9d9" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="560" height="500" fill="url(#ns-wall)" />
      <circle cx="280" cy="250" r="290" fill="url(#ns-glow)" className="screen-glow" />
      {/* A Ramadan lantern left up all year, and a little frame */}
      <g className="screen-glow">
        <circle cx="106" cy="126" r="92" fill="url(#ns-glow)" />
      </g>
      <path d="M106 0v66" stroke="#7fb9b9" strokeWidth="3" />
      <path d="M92 74q14-18 28 0z" fill="#9ad8cc" />
      <path d="M84 90l22-18 22 18-9 62H93z" fill={GLOW} />
      <path d="M84 90l22-18 22 18-9 62H93zM84 90h44M106 90v62M96 90l4 62M117 90l-5 62" fill="none" stroke="#2f7a80" strokeWidth="4" strokeLinejoin="round" />
      <path d="M88 152h36v9H88z" fill="#9ad8cc" />
      <rect x="402" y="70" width="112" height="76" rx="6" fill="#f3fbf8" stroke="#7fb9b9" strokeWidth="6" />
      <text x="458" y="118" textAnchor="middle" fontSize="27" fontWeight="700" fill={c("teal-700")} className="font-quran">
        الحمد لله
      </text>
      {/* Father's phone */}
      <g transform="rotate(-5 116 340)">
        <rect x="68" y="246" width="96" height="182" rx="17" fill={c("brand-950")} />
        <rect x="75" y="253" width="82" height="168" rx="12" fill="#1f5561" />
        <Guard x={116} y={334} scale={1.7} />
      </g>
      {/* A child's phone, in its soft case */}
      <g transform="rotate(5 446 360)">
        <path d="M410 296q0-14 14-14h50q14 0 14 14v118q0 14-14 14h-50q-14 0-14-14z" fill={c("mint-300")} />
        <rect x="418" y="290" width="62" height="130" rx="9" fill="#1f5561" />
        <Guard x={449} y={352} scale={1.25} />
      </g>
      <path d="M0 428h560v72H0z" fill="#17384a" />
      <path d="M0 428h560v9H0z" fill="#4a8790" />
      <Beads d="M34 462q40 24 84 2 30-14 58 4" />
    </svg>
  );
}

/**
 * A quiet room at first light. The phone stands where a door would, closed like his, and a
 * heart carved in it lets the light out: the dearest thing is inside. His slippers and a
 * child's wait in front.
 */
export function DearestInside() {
  return (
    <svg aria-hidden viewBox="0 0 560 460" className="block h-auto w-full rounded-4xl">
      <defs>
        <linearGradient id="di-wall" x2="0" y2="1">
          <stop stopColor="#245a66" />
          <stop offset="1" stopColor="#3f8b8d" />
        </linearGradient>
        <linearGradient id="di-floor" x2="0" y2="1">
          <stop stopColor="#1f4f5a" />
          <stop offset="1" stopColor="#173e4a" />
        </linearGradient>
        <linearGradient id="di-sky" x2="0" y2="1">
          <stop stopColor="#5fa9b3" />
          <stop offset=".6" stopColor="#cfe6da" />
          <stop offset="1" stopColor="#ffd2ae" />
        </linearGradient>
        <linearGradient id="di-wood" x2="1" y2="1">
          <stop stopColor="#c58d68" />
          <stop offset="1" stopColor="#94614a" />
        </linearGradient>
        <linearGradient id="di-heart" x2="0" y2="1">
          <stop stopColor="#fffdf6" />
          <stop offset="1" stopColor="#ffdcb0" />
        </linearGradient>
        <linearGradient id="di-beam" gradientUnits="userSpaceOnUse" x1="0" y1="358" x2="0" y2="456">
          <stop stopColor="#ffe6c6" stopOpacity=".9" />
          <stop offset="1" stopColor="#ffe6c6" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="di-glow">
          <stop stopColor="#ffe3bf" stopOpacity=".95" />
          <stop offset=".4" stopColor="#ffdcb2" stopOpacity=".42" />
          <stop offset="1" stopColor="#ffdcb2" stopOpacity="0" />
        </radialGradient>
        <clipPath id="di-pane">
          <path d="M44 236V148q0-46 42-62 42 16 42 62v88z" />
        </clipPath>
        <clipPath id="di-screen">
          <rect x="199" y="42" width="162" height="306" rx="22" />
        </clipPath>
      </defs>
      <rect width="560" height="460" fill="url(#di-wall)" />
      <circle cx="280" cy="180" r="280" fill="url(#di-glow)" opacity=".62" className="screen-glow" />

      {/* First light at the window */}
      <g clipPath="url(#di-pane)">
        <path d="M40 80h92v160H40z" fill="url(#di-sky)" />
        <g className="dawn-sun">
          <circle cx="104" cy="206" r="22" fill="#fff" fillOpacity=".45" />
          <circle cx="104" cy="206" r="12" fill="#fffaf2" />
        </g>
        <path d="M58 240v-70h-3v-4h3v-12l5-11 5 11v12h3v4h-3v70zM76 240v-18q-1-15 17-23 18 8 17 23v18zM92 190h2v10h-2z" fill="#2c6b74" />
      </g>
      <path d="M86 86v150M44 176h84" stroke="#f3e4d0" strokeWidth="4" />
      <path d="M44 236V148q0-46 42-62 42 16 42 62v88z" fill="none" stroke="#f3e4d0" strokeWidth="8" strokeLinejoin="round" />
      <path d="M32 240h108" stroke="#f3e4d0" strokeWidth="10" strokeLinecap="round" />

      {/* The floor, a rug, and the light from inside */}
      <path d="M0 356h560v104H0z" fill="url(#di-floor)" />
      <path d="M0 350h560v8H0z" fill="#75b5b0" fillOpacity=".55" />
      <ellipse cx="280" cy="412" rx="206" ry="37" fill="#2f7a80" />
      <ellipse cx="280" cy="412" rx="194" ry="32" fill="none" stroke="#9fdccd" strokeOpacity=".6" strokeWidth="2.5" />
      <path d="M196 358h168l74 102H122z" fill="url(#di-beam)" />

      {/* A plant by the wall */}
      <path d="M480 312q-6-52-34-70 2 48 34 70zM480 312q-2-62 8-96 20 42-8 96zM480 312q8-50 40-60-6 46-40 60z" fill="#8fd6bd" />
      <path d="M480 316q-2-50 6-80M480 314q-8-34-26-58M480 314q12-34 32-52" fill="none" stroke="#4fa492" strokeWidth="2" />
      <path d="M456 312h48l-6 48h-36z" fill="#e0b08c" />
      <path d="M452 306h56v12h-56z" fill="#efc6a4" />

      {/* The phone, its door closed, and what is inside shining through */}
      <rect x="186" y="29" width="188" height="332" rx="33" fill="#0d1a29" />
      <rect x="188.5" y="31.5" width="183" height="327" rx="30.5" fill="none" stroke="#5d8f9b" strokeOpacity=".7" strokeWidth="1.5" />
      <g clipPath="url(#di-screen)">
        <path d="M199 42h162v306H199z" fill="url(#di-wood)" />
        <path d="M211 336V118q0-40 28-54 30 14 30 54v218zM291 336V118q0-40 30-54 28 14 28 54v218z" fill="#7f503c" fillOpacity=".28" stroke="#f0cba9" strokeOpacity=".5" strokeWidth="2.5" />
        <path d="M280 42v306" stroke="#6b4030" strokeWidth="6" />
        <path d="M280 42v306" stroke="#ffeccf" strokeWidth="2.5" />
        <circle cx="280" cy="170" r="150" fill="url(#di-glow)" className="screen-glow" />
      </g>
      <path d="M280 221c-61-38-58-90-23-90 13 0 20 10 23 18 3-8 10-18 23-18 35 0 38 52-23 90z" fill="url(#di-heart)" stroke="#a06b4e" strokeWidth="3" strokeLinejoin="round" />
      <rect x="260" y="50" width="40" height="8" rx="4" fill="#0d1a29" />
      <rect x="235" y="262" width="90" height="18" rx="9" fill="#fbe7cd" />
      <rect x="245" y="254" width="11" height="34" rx="4" fill="#6b4030" />
      <rect x="304" y="254" width="11" height="34" rx="4" fill="#6b4030" />
      <Slippers x={246} y={408} scale={1.12} sole="#e4edf0" strap="#17304a" />
      <Slippers x={322} y={414} scale={0.58} sole="#fff" strap={c("mint-400")} />
    </svg>
  );
}
