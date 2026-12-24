/**
 * The home page's story, «a door closed in the name of Allah», in four pictures. No people
 * are drawn: big slippers beside small ones, a coat over a school bag, two prayer rugs. Decorative:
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

/** Fajr: the light comes in over a big prayer rug and a small one, side by side. */
export function FajrTogether() {
  const rug = (x: number, w: number, d: number, cloth: string, line: string) => (
    <g transform={`translate(${x} 316)`}>
      <path d={`M${w * 0.12} 0h${w * 0.76}l${w * 0.12} ${d}H0z`} fill={cloth} />
      <path d={`M${w * 0.18} ${d * 0.09}h${w * 0.64}l${w * 0.09} ${d * 0.82}H${w * 0.09}z`} fill="none" stroke={line} strokeWidth="3" />
      <path d={`M${w * 0.24} ${d * 0.8}l${w * 0.03}-${d * 0.36}q${w * 0.02}-${d * 0.16} ${w * 0.23}-${d * 0.24} ${w * 0.21} ${d * 0.08} ${w * 0.23} ${d * 0.24}l${w * 0.03} ${d * 0.36}z`} fill={line} fillOpacity=".85" />
      <path
        d={Array.from({ length: Math.round(w / 11) }, (_, i, n = Math.round(w / 11)) => `M${((i + 0.5) * w) / n} ${d}v7`).join("")}
        stroke={line}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </g>
  );
  return (
    <svg aria-hidden viewBox="0 0 560 460" className="block h-auto w-full rounded-4xl">
      <defs>
        <linearGradient id="ft-sky" x2="0" y2="1">
          <stop stopColor="#5fa9b0" />
          <stop offset=".5" stopColor="#bfe3d6" />
          <stop offset=".8" stopColor="#ffe3c9" />
          <stop offset="1" stopColor="#ffd3b4" />
        </linearGradient>
        <linearGradient id="ft-beam" x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff1e2" stopOpacity=".1" />
        </linearGradient>
        <clipPath id="ft-arch">
          <path d="M168 292V148q0-78 112-114 112 36 112 114v144z" />
        </clipPath>
      </defs>
      <rect width="560" height="460" fill="#dff3ec" />
      <path d="M0 304h560v156H0z" fill="#c3e4da" />
      <path d="M0 298h560v8H0z" fill="#fff" />
      <g clipPath="url(#ft-arch)">
        <rect x="160" y="30" width="240" height="270" fill="url(#ft-sky)" />
        <g className="dawn-sun">
          <circle cx="308" cy="178" r="76" fill="#fff" fillOpacity=".4" />
          <circle cx="308" cy="178" r="42" fill="#fffaf2" />
        </g>
        <path d="M206 300V168h-5v-7h5v-32l8-18 8 18v32h5v7h-5v132zM252 300v-58q-6-44 56-68 62 24 56 68v58zM305.500 150h5v26h-5z" fill={c("teal-700")} />
        <path d="M168 266h42v34h-42zM358 254h40v46h-40z" fill={c("teal-800")} />
        <path d="M236 98q8-8 15 0 7-8 15 0M330 82q7-7 13 0 6-7 13 0M344 118q6-6 11 0 5-6 11 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path d="M168 296V148q0-78 112-114 112 36 112 114v148" fill="none" stroke="#fff" strokeWidth="14" />
      <path d="M176 306h208l84 154H92z" fill="url(#ft-beam)" />
      {rug(122, 176, 118, "#2b6d76", "#c9f1e3")}
      {rug(334, 112, 82, "#4bae9b", "#f0fcf7")}
      {/* The ewer, still wet from wudu */}
      <path d="M46 402q-10-40 14-52v-14h20v14q24 12 14 52-24 12-48 0z" fill={c("teal-500")} />
      <path d="M92 366q22-6 24-28M52 344q-22 10-12 38" fill="none" stroke={c("teal-500")} strokeWidth="7" strokeLinecap="round" />
      <path d="M58 336h24v-7H58z" fill={c("teal-700")} />
      <Slippers x={478} y={428} scale={0.8} sole="#5c8b98" strap={c("teal-800")} />
      <Slippers x={526} y={438} scale={0.5} sole={c("mint-300")} strap={c("teal-600")} />
    </svg>
  );
}
