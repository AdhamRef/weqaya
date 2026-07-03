import { LogoMark } from "@/components/ui/logo";

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-aurora">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex size-20 items-center justify-center">
          <div className="absolute size-20 rounded-full bg-mint-300/30 animate-pulse-ring" />
          <div className="relative flex size-16 items-center justify-center rounded-2xl bg-white shadow-lift animate-float">
            <LogoMark className="h-9" />
          </div>
        </div>
        <span className="text-sm font-bold text-ink-400">لحظة من فضلك…</span>
      </div>
    </div>
  );
}
