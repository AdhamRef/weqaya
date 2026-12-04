import { buttonClasses } from "@/components/ui/button";
import { AppDownloadLink, OtherPlatformLink } from "@/components/app-download-link";
import {
  ArrowLeft,
  Download,
  Sparkles,
  ShieldCheck,
  SlidersHorizontal,
  Gift,
  Wifi,
  Check,
  Router,
  Monitor,
  Smartphone,
  Apple,
} from "lucide-react";

const TRUST_CHIPS = [
  { icon: Gift, label: "مجانية ١٠٠٪" },
  { icon: SlidersHorizontal, label: "تتحكّم بها وتعدّلها" },
  { icon: Wifi, label: "على كل أجهزتك" },
];

// Floating accent chips around the visual (desktop only).
const FLOAT_CHIPS = [
  { label: "لا إباحية", className: "top-14 -right-3", delay: "0s" },
  { label: "تطبيقات محجوبة", className: "top-1/2 -left-4", delay: "0.9s" },
];

const APP_STATUS = ["تحجب ما اخترته بالضبط", "على كل أجهزة العائلة"];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-aurora">
      <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-12 pt-6 sm:gap-12 sm:px-6 sm:pb-16 sm:pt-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:pb-24 lg:pt-16">
        {/* ── Copy ── */}
        <div className="animate-fade-up text-center lg:text-right">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/70 px-4 py-1.5 text-sm font-bold text-brand-600 shadow-soft">
            <Sparkles className="size-4 text-teal-400" />
            حصنٌ رقمي لك ولأهلك مجانًا بالكامل
          </span>

          <h1 className="mt-5 text-balance text-[1.75rem] font-extrabold leading-[1.2] tracking-tight text-brand-800 sm:mt-6 sm:text-4xl lg:text-5xl lg:leading-[1.15]">
            احمِ نفسك وأهلك من
            <span className="text-gradient"> الإباحية والمحتوى الضار </span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-pretty text-base leading-7 text-ink-600 sm:mt-6 sm:text-lg sm:leading-8 lg:mx-0">
            خطرٌ يتسلّل إلى هواتف من تحب في صمت، ويترك أثره في القلب والبيت. وقاية
            تبني لك حصنًا خاصًا يحجب الإباحية والمحتوى الضار والتطبيقات التي
            تختارها — على كل الأجهزة، تتحكّم به وتعدّله وقتما شئت.{" "}
            <span className="font-bold text-brand-700">
              مجانًا تمامًا، لأن حماية أهلك أمانة.
            </span>
          </p>

          <div className="mt-6 flex flex-col items-center gap-3 sm:mt-8 lg:items-start">
            <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
              <AppDownloadLink
                className={buttonClasses({
                  size: "lg",
                  className:
                    "group w-full sm:w-auto cursor-pointer relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(120deg,var(--color-brand-500),var(--color-teal-400)_55%,var(--color-mint-400))] bg-size-[200%_auto] px-7 py-3 text-base font-semibold text-white shadow-[0_12px_34px_-10px_rgba(76,160,168,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-right hover:shadow-[0_18px_42px_-10px_rgba(76,160,168,0.95)] active:translate-y-0 active:scale-[0.98]",
                })}
                iosChildren={
                  <>
                    <Apple className="size-5" />
                    ثبّت وقاية على الآيفون
                    <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
                  </>
                }
              >
                {/* Shine sweep on hover */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
                <Download className="size-5" />
                حمّل تطبيق وقاية لأندرويد
                <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
              </AppDownloadLink>
              <OtherPlatformLink
                className={buttonClasses({ variant: "outline", size: "lg", className: "w-full sm:w-auto" })}
                iosLabel={
                  <>
                    <Apple className="size-5" />
                    للآيفون والآيباد
                  </>
                }
                androidLabel={
                  <>
                    <Smartphone className="size-5" />
                    لأندرويد
                  </>
                }
              />
            </div>
            <a
              href="/start"
              className="text-sm font-bold text-ink-500 underline decoration-ink-200 underline-offset-4 transition-colors hover:text-brand-600 hover:decoration-brand-300"
            >
              أو فعّل الحماية من الموقع بدون تطبيق
            </a>
          </div>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 sm:mt-9 sm:gap-x-6 sm:gap-y-3 lg:justify-start">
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

        {/* ── Visual — the image framed as a living "protection app" ── */}
        <div className="relative mx-auto w-full max-w-sm animate-fade-in sm:max-w-md lg:max-w-none">
          {/* Ambient glow */}
          <div aria-hidden className="pointer-events-none absolute -inset-6">
            <div className="absolute right-4 top-0 size-56 rounded-full bg-mint-300/35 blur-3xl sm:size-72" />
            <div className="absolute -left-2 bottom-2 size-52 rounded-full bg-teal-300/30 blur-3xl sm:size-64" />
          </div>

          {/* Soft pulsing rings behind the card */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="size-56 rounded-full bg-mint-300/20 animate-pulse-ring sm:size-72" />
            <div
              className="absolute size-56 rounded-full bg-teal-400/15 animate-pulse-ring sm:size-72"
              style={{ animationDelay: "1.3s" }}
            />
          </div>

          {/* Framed "app" card */}
          <div className="relative rounded-[2rem] bg-linear-to-br from-white/85 to-white/45 p-2.5 shadow-lift ring-1 ring-white/70 backdrop-blur">
            {/* Header bar */}
            <div className="flex items-center gap-2 px-2 pb-2.5 pt-1">
              <span className="flex size-7 items-center justify-center rounded-lg bg-linear-to-br from-mint-300 to-teal-500 text-white">
                <ShieldCheck className="size-4" />
              </span>
              <span className="text-sm font-extrabold text-brand-700">وقاية</span>
              <span className="ms-auto inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-2 py-0.5 text-[11px] font-bold text-mint-700">
                <span className="size-1.5 animate-pulse rounded-full bg-mint-500" />
                نشط
              </span>
            </div>

            {/* The image */}
            <div className="relative overflow-hidden rounded-[1.5rem] ring-1 ring-ink-100">
              <img
                src="/img1.webp"
                alt="لوحة وقاية تحمي أجهزة العائلة من المحتوى الضار"
                className="w-full object-cover"
              />
            </div>

            {/* Caption bullets */}
            <div className="mt-2.5 space-y-2 px-1">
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

            {/* Device row */}
            <div className="mt-3 flex items-center justify-center gap-6 border-t border-ink-100 px-2 pb-1 pt-3 text-ink-300">
              <Router className="size-5" />
              <Monitor className="size-5" />
              <Smartphone className="size-5" />
            </div>
          </div>

          {/* Floating stat badge */}
          <div className="absolute -bottom-5 -left-2 hidden items-center gap-2.5 rounded-2xl border border-mint-100 bg-white/95 p-3 shadow-card backdrop-blur sm:flex">
            <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-mint-400 to-teal-500 text-white">
              <ShieldCheck className="size-5" />
            </span>
            <div className="leading-tight">
              <div className="font-latin text-lg font-extrabold text-brand-800">
                ١٠٠٪
              </div>
              <div className="text-[11px] font-bold text-ink-500">حماية مجانية</div>
            </div>
          </div>

          {/* Floating accent chips (desktop) */}
          {FLOAT_CHIPS.map((item) => (
            <span
              key={item.label}
              style={{ animationDelay: item.delay }}
              className={`absolute ${item.className} hidden animate-float items-center gap-2 rounded-full border border-mint-100 bg-white/95 px-3 py-1.5 text-xs font-bold text-brand-700 shadow-card backdrop-blur sm:inline-flex`}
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
