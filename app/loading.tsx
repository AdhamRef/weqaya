import { LogoMark } from "@/components/ui/logo";

export default function Loading() {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-aurora">
      {/* Texture + ambient light */}
      <div className="bg-grid pointer-events-none absolute inset-0" />
      <div className="animate-float pointer-events-none absolute -left-24 top-1/4 size-72 rounded-full bg-teal-300/25 blur-3xl" />
      <div
        className="animate-float pointer-events-none absolute -right-20 bottom-1/5 size-80 rounded-full bg-mint-300/25 blur-3xl"
        style={{ animationDelay: "-3s" }}
      />

      <div className="relative z-10 flex flex-col items-center gap-9 px-8">
        {/* Emblem */}
        <div className="relative flex size-40 items-center justify-center">
          {/* Staggered pulse rings */}
          <div className="animate-pulse-ring absolute size-28 rounded-full bg-mint-300/30" />
          <div
            className="animate-pulse-ring absolute size-28 rounded-full bg-teal-300/25"
            style={{ animationDelay: "0.8s" }}
          />
          <div
            className="animate-pulse-ring absolute size-28 rounded-full bg-brand-300/20"
            style={{ animationDelay: "1.6s" }}
          />

          {/* Rotating conic arc */}
          <div
            className="animate-spin-slow absolute size-36 rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0deg, var(--color-mint-400) 70deg, var(--color-teal-400) 150deg, transparent 240deg)",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))",
            }}
          />



          {/* Logo card */}
          <div className="shadow-lift relative flex size-20 items-center justify-center rounded-full bg-white ring-1 ring-white/60">
            <LogoMark className="h-10" />
          </div>
        </div>

        {/* Copy + progress */}
        <div className="animate-fade-in flex flex-col items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-lg font-extrabold tracking-tight text-brand-700">
              لحظة من فضلك
            </span>
            <span className="flex items-end gap-1 pb-1">
              <span className="animate-dot size-1.5 rounded-full bg-teal-400" />
              <span
                className="animate-dot size-1.5 rounded-full bg-teal-400"
                style={{ animationDelay: "0.18s" }}
              />
              <span
                className="animate-dot size-1.5 rounded-full bg-teal-400"
                style={{ animationDelay: "0.36s" }}
              />
            </span>
          </div>

          {/* Indeterminate progress */}
          <div className="mt-1 h-1 w-52 overflow-hidden rounded-full bg-ink-200/70">
            <div className="animate-progress h-full w-2/5 rounded-full bg-gradient-to-r from-mint-400 to-teal-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
