import { Check } from "lucide-react";
import { num } from "@/components/app-ui/kit";
import { cn } from "@/lib/utils";

export interface Step {
  title: string;
  text?: string;
  state?: "done" | "now" | "next";
  action?: React.ReactNode;
}

/** A short path: what's done, what's now, what comes after. */
export function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol>
      {steps.map((s, i) => {
        const state = s.state ?? "next";
        return (
          <li key={s.title} className="relative flex gap-4 pb-6 last:pb-0">
            {i < steps.length - 1 && (
              <span aria-hidden className={cn("absolute inset-s-[1.1875rem] top-10 bottom-0 w-0.5", state === "done" ? "bg-mint-300" : "bg-ink-200")} />
            )}
            <span
              className={cn(
                "relative flex size-10 shrink-0 items-center justify-center rounded-full font-extrabold",
                state === "done" && "bg-mint-100 text-mint-700",
                state === "now" && "bg-amber-400 text-brand-900",
                state === "next" && "bg-ink-100 text-ink-600",
              )}
            >
              {state === "done" ? <Check className="size-5" strokeWidth={3} aria-label="تم" /> : num(i + 1)}
            </span>
            <div className="min-w-0 flex-1 pt-1.5" aria-current={state === "now" ? "step" : undefined}>
              <p className={cn("font-extrabold", state === "done" ? "text-ink-600" : "text-brand-800")}>{s.title}</p>
              {s.text && <p className="mt-0.5 text-sm leading-6 text-ink-600">{s.text}</p>}
              {s.action && <div className="mt-3">{s.action}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A protection that went silent: what to try before installing it again. */
export function checkSteps(check: React.ReactNode, reinstall?: React.ReactNode): Step[] {
  return [
    { title: "افتح الجهاز وتأكد أنه متصل بالإنترنت", text: "الجهاز المغلق أو غير المتصل لا يظهر له نشاط.", state: "now" },
    { title: "افتح أي موقع منه، ثم اضغط «تحقّق الآن»", state: "now", action: check },
    {
      title: "ما زلنا لا نرى نشاطًا؟",
      text: "الأغلب أن الحماية توقفت على هذا الجهاز. إعداداتك محفوظة، وما ينقص هو تركيبها عليه من جديد.",
      action: reinstall,
    },
  ];
}

/** Where someone stands between signing up and the first activity. */
export function setupSteps(at: "install" | "activity", action?: React.ReactNode): Step[] {
  return [
    { title: "أنشأت حسابك واخترت ما تحجبه", state: "done" },
    {
      title: "ركّب الحماية على الجهاز",
      text: at === "install" ? "خطوات واضحة على حسب جهازك." : undefined,
      state: at === "install" ? "now" : "done",
      action: at === "install" ? action : undefined,
    },
    {
      title: "نتأكد أنها تعمل",
      text: "افتح أي موقع من الجهاز نفسه، وسترى هنا أول نشاط.",
      state: at === "activity" ? "now" : "next",
      action: at === "activity" ? action : undefined,
    },
  ];
}
