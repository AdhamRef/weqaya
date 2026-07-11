import { ButtonLink } from "@/components/ui/button";
import {
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  SlidersHorizontal,
  Gift,
  Wifi,
  Check,
  Router,
  Monitor,
  Smartphone,
} from "lucide-react";

const TRUST_CHIPS = [
  { icon: Gift, label: "مجانية ١٠٠٪" },
  { icon: SlidersHorizontal, label: "تتحكّم بها وتعدّلها" },
  { icon: Wifi, label: "على كل أجهزتك" },
];

const ORBIT = [
  { label: "لا إباحية", className: "top-4 right-0", delay: "0s" },
  { label: "لا محتوى ضار", className: "top-1/3 -left-3", delay: "1.2s" },
  { label: "تطبيقات محجوبة", className: "bottom-24 right-1", delay: "0.6s" },
  { label: "بيت مطمئن", className: "bottom-6 left-6", delay: "1.8s" },
];

const APP_STATUS = ["تحجب ما اخترته بالضبط", "على كل أجهزة العائلة"];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-aurora">
      <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pb-24 lg:pt-16">
        {/* Copy */}
        <div className="animate-fade-up text-center lg:text-right">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/70 px-4 py-1.5 text-sm font-bold text-brand-600 shadow-soft">
            <Sparkles className="size-4 text-teal-400" />
            حصنٌ رقمي لك ولأهلك — مجانًا بالكامل
          </span>

          <h1 className="mt-6 text-balance text-4xl font-extrabold leading-[1.2] tracking-tight text-brand-800 sm:text-5xl lg:text-6xl lg:leading-[1.15]">
            احمِ نفسك وأهلك من
            <span className="text-gradient"> الإباحية والمحتوى الضار </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-8 text-ink-600 lg:mx-0">
            خطرٌ يتسلّل إلى هواتف من تحب في صمت، ويترك أثره في القلب والبيت. وقاية
            تبني لك حصنًا خاصًا يحجب الإباحية والمحتوى الضار والتطبيقات التي
            تختارها — على كل الأجهزة، تتحكّم به وتعدّله وقتما شئت.{" "}
            <span className="font-bold text-brand-700">
              مجانًا تمامًا، لأن حماية أهلك أمانة.
            </span>
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <ButtonLink href="/start" size="lg" className="group w-full sm:w-auto cursor-pointer relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(120deg,var(--color-brand-500),var(--color-teal-400)_55%,var(--color-mint-400))] bg-size-[200%_auto] px-7 py-3 text-base font-semibold text-white shadow-[0_12px_34px_-10px_rgba(76,160,168,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-right hover:shadow-[0_18px_42px_-10px_rgba(76,160,168,0.95)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none"
              >
                {/* Shine sweep on hover */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
              <ShieldCheck className="size-5" />
             ابدأ الحماية مجانا
              <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
            </ButtonLink>
            <ButtonLink
              href="#how"
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
            >
              كيف تعمل؟
            </ButtonLink>
          </div>

          <ul className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 lg:justify-start">
            {TRUST_CHIPS.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 text-sm font-bold text-ink-600"
              >
                <Icon className="size-4 text-mint-500" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        {/* Visual — the protection app, protecting a connected family */}
        <div className="relative mx-auto flex aspect-square w-full max-w-md items-center justify-center animate-fade-in">
          {/* Soft glow */}
          <div className="pointer-events-none absolute size-80 rounded-full bg-linear-to-br from-mint-300/40 via-teal-300/25 to-transparent blur-2xl" />

          {/* Sparkles */}
          <span className="absolute right-8 top-10 size-2 rounded-full bg-mint-300" />
          <span className="absolute left-12 top-1/4 size-1.5 rounded-full bg-teal-300" />
          <span className="absolute bottom-24 left-6 size-2.5 rounded-full bg-brand-200" />

          {/* Pulse rings */}
          <div className="absolute size-52 rounded-full bg-mint-300/25 animate-pulse-ring" />
          <div
            className="absolute size-52 rounded-full bg-teal-400/20 animate-pulse-ring"
            style={{ animationDelay: "1.2s" }}
          />

          {/* Phone (float on the wrapper, tilt on the phone — separate transforms) */}
          <div className="relative animate-float">
            <div className="w-60 rotate-[-5deg] rounded-[2.75rem] bg-linear-to-br from-brand-800 to-brand-950 p-2.5 shadow-lift">
              <div className="overflow-hidden rounded-[2.25rem] bg-linear-to-b from-brand-50 to-white">
                {/* Notch */}
                <div className="mx-auto h-6 w-28 rounded-b-2xl bg-brand-900" />

                <div className="px-5 pb-6 pt-4">
                  {/* App header */}
                  <div className="flex items-center gap-2">
                    <span className="flex size-8 items-center justify-center rounded-xl bg-linear-to-br from-mint-300 to-teal-500 text-white">
                      <ShieldCheck className="size-5" />
                    </span>
                    <span className="text-sm font-extrabold text-brand-700">وقاية</span>
                    <span className="ms-auto inline-flex items-center gap-1 rounded-full bg-mint-100 px-2 py-0.5 text-[11px] font-bold text-mint-700">
                      <span className="size-1.5 rounded-full bg-mint-500" />
                      نشط
                    </span>
                  </div>

                  {/* Status emblem */}
                  <div className="mt-6 flex flex-col items-center text-center">
                    <div className="flex size-24 items-center justify-center rounded-full bg-linear-to-br from-mint-300 via-teal-400 to-brand-500 text-white shadow-card">
                      <ShieldCheck className="size-11" />
                    </div>
                    <div className="mt-4 text-xl font-extrabold text-brand-800">محمي</div>
                    <div className="mt-0.5 text-xs text-ink-500">
                      أهلك في أمان الآن
                    </div>
                  </div>

                  {/* Status rows */}
                  <div className="mt-5 space-y-2">
                    {APP_STATUS.map((row) => (
                      <div
                        key={row}
                        className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2 text-xs font-bold text-brand-700 ring-1 ring-ink-100"
                      >
                        <span className="flex size-4 items-center justify-center rounded-full bg-mint-100 text-mint-600">
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                        {row}
                      </div>
                    ))}
                  </div>

                  {/* Protected devices */}
                  <div className="mt-5 flex items-center justify-center gap-4 border-t border-ink-100 pt-4 text-ink-300">
                    <Router className="size-5" />
                    <Monitor className="size-5" />
                    <Smartphone className="size-5" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Orbiting positive guarantees */}
          {ORBIT.map((item) => (
            <span
              key={item.label}
              style={{ animationDelay: item.delay }}
              className={`absolute ${item.className} inline-flex animate-float items-center gap-2 rounded-full border border-mint-100 bg-white/95 px-3 py-1.5 text-xs font-bold text-brand-700 shadow-card backdrop-blur`}
            >
              <span className="flex size-4 items-center justify-center rounded-full bg-mint-100 text-mint-600">
                <Check className="size-3" strokeWidth={3} />
              </span>
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
