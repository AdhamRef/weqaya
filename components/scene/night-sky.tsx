import { cn } from "@/lib/utils";

/** [left %, top %, size in px, seconds for one slow glimmer, seconds before the first]. */
export type Glimmer = [number, number, number, number, number];

/**
 * A real night: far stars and haze that drift slowly, with fine grain so the dark never looks
 * flat. The textures live in public/scene. Their stars are too small to be mistaken for the
 * dots of Arabic letters; [glimmers] are brighter, so place them clear of any words.
 */
export function NightSky({ glimmers = [], className, children }: { glimmers?: Glimmer[]; className?: string; children?: React.ReactNode }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="sky-drift absolute -inset-[4%] bg-[url(/scene/sky.webp)] bg-[length:max(100%,87.5rem)_auto] bg-top bg-repeat-y" />
      {glimmers.map(([x, y, size, every, wait]) => (
        <span
          key={`${x}-${y}`}
          className="sky-glimmer absolute hidden rounded-full bg-white shadow-[0_0_7px_1px_rgb(190_230_255/0.55)] lg:block"
          style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDuration: `${every}s`, animationDelay: `${wait}s` }}
        />
      ))}
      {children}
      <div className="absolute inset-0 bg-[url(/scene/grain.png)] opacity-[0.13]" />
    </div>
  );
}

/** The crescent. It sinks slowly as the reader moves through the night. */
export function Moon({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("moon pointer-events-none absolute aspect-square", className)}>
      <div className="absolute -inset-[70%] rounded-full bg-[radial-gradient(closest-side,rgb(190_235_230/0.2),rgb(150_215_215/0.07)_45%,transparent)]" />
      <div className="absolute inset-0 bg-[url(/scene/moon.webp)] bg-contain" />
    </div>
  );
}

/** Low mist moving over the roofs. */
export function Mist({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 overflow-hidden", className)}>
      <div className="mist-drift absolute inset-y-0 left-0 w-[calc(100%+87.5rem)] bg-[url(/scene/mist.webp)] bg-[length:87.5rem_100%] bg-repeat-x" />
    </div>
  );
}
