import { Check } from "lucide-react";
import Link from "next/link";
import { City } from "@/components/scene/city";
import { Stars } from "@/components/scene/stars";
import { ShieldFace } from "@/components/ui/shield-face";
import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

export interface PlanLine {
  label: string;
  /** What they chose, once that question is behind them. */
  value?: string;
  state: "done" | "now" | "next";
  onEdit?: () => void;
}

/** Wide screens: the protection taking shape beside the questions, answer by answer. */
export function PlanPanel({ lines, signedIn }: { lines: PlanLine[]; signedIn: boolean }) {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-hidden bg-linear-to-b from-brand-950 to-teal-800 px-8 pt-8 text-white lg:flex xl:px-10">
      <Stars className="inset-x-0 top-0 h-24 w-full opacity-80" />
      <Link href={signedIn ? "/dashboard" : "/"} className="relative flex items-center gap-3 self-start rounded-xl">
        <LogoMark className="h-11" />
        <span className="text-2xl font-extrabold">وقاية</span>
      </Link>

      <div className="relative my-auto min-h-0 overflow-y-auto py-8 [scrollbar-width:none]">
        <ShieldFace mood="happy" className="h-auto w-20 xl:w-24" />
        <p className="mt-6 text-2xl font-extrabold leading-snug xl:text-[1.75rem]">بيتك يضيء نافذة نافذة</p>
        <ol className="mt-7">
          {lines.map((line, i) => (
            <li key={line.label} aria-current={line.state === "now" ? "step" : undefined} className="relative flex gap-4 pb-6 last:pb-0">
              {i < lines.length - 1 && (
                <span aria-hidden className={cn("absolute inset-s-3.5 top-8 -bottom-0.5 w-0.5 rounded-full", line.state === "done" ? "bg-mint-400" : "bg-white/12")} />
              )}
              <span
                aria-hidden
                className={cn(
                  "relative flex size-7.5 shrink-0 items-center justify-center rounded-full text-sm font-extrabold transition-colors",
                  line.state === "done" && "bg-mint-300 text-brand-900",
                  line.state === "now" && "bg-white text-brand-800",
                  line.state === "next" && "bg-white/10 text-brand-200",
                )}
              >
                {line.state === "done" ? <Check className="size-4" strokeWidth={3} /> : (i + 1).toLocaleString("ar-EG")}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block pt-0.5 font-bold", line.state === "next" ? "text-brand-200" : "text-white")}>{line.label}</span>
                {line.value && <span className="mt-0.5 block text-sm leading-6 text-brand-200">{line.value}</span>}
              </span>
              {line.onEdit && (
                <button
                  type="button"
                  onClick={line.onEdit}
                  aria-label={`تعديل: ${line.label}`}
                  className="-my-1.5 min-h-11 self-start rounded-lg px-2 text-sm font-bold text-mint-300 hover:underline"
                >
                  تعديل
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>

      <p className="relative text-[0.9375rem] leading-7 text-brand-100">مجاني كله. وما تختاره الآن تستطيع تعديله لاحقًا.</p>
      <City className="-mx-8 mt-5 h-28 w-[calc(100%+4rem)] max-w-none shrink-0 xl:-mx-10 xl:w-[calc(100%+5rem)]" />
    </aside>
  );
}
