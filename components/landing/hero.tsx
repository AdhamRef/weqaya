import { ButtonLink } from "@/components/ui/button";
import {
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Clock,
  Gift,
  Wifi,
  Check,
  Router,
  Monitor,
  Smartphone,
} from "lucide-react";

const TRUST_CHIPS = [
  { icon: Gift, label: "مجاني بالكامل" },
  { icon: Clock, label: "أقل من ٣ دقائق" },
  { icon: Wifi, label: "يعمل على كل الأجهزة" },
];

const ORBIT = [
  { label: "لا إباحية", className: "top-4 right-0", delay: "0s" },
  { label: "لا احتيال", className: "top-1/3 -left-3", delay: "1.2s" },
  { label: "لا عنف", className: "bottom-24 right-1", delay: "0.6s" },
  { label: "لا مقامرة", className: "bottom-6 left-6", delay: "1.8s" },
];

const APP_STATUS = ["حماية نشطة على كل الأجهزة", "تصفّح آمن للجميع"];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-aurora">
      <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28 lg:pt-24">
        {/* Copy */}
        <div className="animate-fade-up text-center lg:text-right">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/70 px-4 py-1.5 text-sm font-bold text-brand-600 shadow-soft">
            <Sparkles className="size-4 text-teal-400" />
            منصة الأمان الرقمي للعائلة
          </span>

          <h1 className="mt-6 text-balance text-4xl font-extrabold leading-[1.2] tracking-tight text-brand-800 sm:text-5xl lg:text-6xl lg:leading-[1.15]">
            احمِ عائلتك من
            <span className="text-gradient"> المحتوى الضار </span>
            على الإنترنت
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-8 text-ink-600 lg:mx-0">
            نفهم وضعك، نوصيك بالحل الأمثل، ونرشدك خطوة بخطوة حتى تصبح محميًا. بلا
            مصطلحات تقنية، وبلا حيرة — فقط حماية تعمل.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <ButtonLink href="/start" size="lg" className="group w-full sm:w-auto">
              <ShieldCheck className="size-5" />
              احمِ إنترنتي الآن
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
                      عائلتك في أمان الآن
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
