"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import confetti from "canvas-confetti";
import {
  ShieldCheck,
  Check,
  Ban,
  Lock,
  SearchCheck,
  Sparkles,
  Lightbulb,
  ArrowLeft,
  MessageCircleHeart,
  PlusCircle,
  LayoutDashboard,
  Eye,
  Heart,
  PartyPopper,
  Clock,
  RefreshCw,
  Gauge,
  Headset,
  Share2,
  UserPlus,
  HeartHandshake,
  BookOpenText,
} from "lucide-react";
import { VolunteerSection } from "@/components/volunteer/volunteer-section";
import { ButtonLink } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export interface CelebrationData {
  childName: string | null;
  /** Names of devices we saw resolving, or the labels they configured. */
  devices: string[];
  /** Whether live NextDNS activity backs this (vs. a just-installed profile). */
  live: boolean;
  categories: string[];
  apps: string[];
  safeSearch: boolean;
  securityCount: number;
  blocklistLabels: string[];
}

type Tint = "brand" | "teal" | "mint" | "amber";

/** Colorful tint presets so each section pops in its own hue. */
const TINTS: Record<
  Tint,
  { card: string; chip: string; icon: string; grad: string; ring: string; text: string }
> = {
  brand: {
    card: "border-brand-200 bg-brand-50/60",
    chip: "bg-brand-100 text-brand-700",
    icon: "text-brand-600",
    grad: "from-brand-400 to-brand-600",
    ring: "ring-brand-200",
    text: "text-brand-700",
  },
  teal: {
    card: "border-teal-200 bg-teal-50/60",
    chip: "bg-teal-100 text-teal-700",
    icon: "text-teal-600",
    grad: "from-teal-400 to-teal-600",
    ring: "ring-teal-200",
    text: "text-teal-700",
  },
  mint: {
    card: "border-mint-200 bg-mint-50/60",
    chip: "bg-mint-100 text-mint-700",
    icon: "text-mint-600",
    grad: "from-mint-400 to-mint-600",
    ring: "ring-mint-200",
    text: "text-mint-700",
  },
  amber: {
    card: "border-amber-200 bg-amber-50/70",
    chip: "bg-amber-100 text-amber-700",
    icon: "text-amber-600",
    grad: "from-amber-400 to-amber-500",
    ring: "ring-amber-200",
    text: "text-amber-700",
  },
};

/* ── Motion helpers ───────────────────────────────────
   One source of truth for the user's motion preference, checked at call time
   (not cached) so it stays correct if the OS setting changes mid-session. */
const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The celebration palette, pulled from the same design tokens the UI uses. */
const CONFETTI_COLORS = [
  "#5eead4", // mint-300
  "#2dd4bf", // teal-400
  "#34d399", // emerald-ish mint
  "#a78bfa", // brand-400
  "#8b5cf6", // brand-500
  "#f59e0b", // amber-500
  "#fbbf24", // amber-400
];

/**
 * Fires a real confetti celebration using canvas-confetti.
 *  - one central burst for the "pop"
 *  - twin side-cannons for ~1s so the middle of the screen stays readable
 *  - fully skipped when the user asked for reduced motion
 * Returns a `fire` callback so the shield can be tapped to celebrate again.
 */
function useConfettiCelebration() {
  const rafRef = useRef<number | null>(null);

  const fire = useCallback(() => {
    if (prefersReducedMotion()) return;

    const shared = {
      colors: CONFETTI_COLORS,
      disableForReducedMotion: true,
      scalar: 1.05,
      ticks: 240,
    };

    // The opening pop, a little above center.
    confetti({
      ...shared,
      particleCount: 130,
      spread: 78,
      startVelocity: 46,
      gravity: 0.9,
      origin: { x: 0.5, y: 0.32 },
    });

    // Twin cannons from the lower corners, tapering off over ~1s.
    const end = Date.now() + 1000;
    const frame = () => {
      confetti({
        ...shared,
        particleCount: 5,
        angle: 60,
        spread: 62,
        startVelocity: 55,
        origin: { x: 0, y: 0.7 },
      });
      confetti({
        ...shared,
        particleCount: 5,
        angle: 120,
        spread: 62,
        startVelocity: 55,
        origin: { x: 1, y: 0.7 },
      });
      if (Date.now() < end) rafRef.current = requestAnimationFrame(frame);
    };
    frame();
  }, []);

  // Kick it off shortly after mount, once the hero has settled in.
  useEffect(() => {
    const t = window.setTimeout(fire, 320);
    return () => {
      window.clearTimeout(t);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      confetti.reset();
    };
  }, [fire]);

  return fire;
}

/** Counts from 0 → target with an ease-out curve. Respects reduced motion
 *  by snapping straight to the final value. Starts only when `run` is true. */
function useCountUp(target: number, run: boolean, duration = 1100) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!run) return;
    if (prefersReducedMotion() || target === 0) {
      // Defer into a frame so we never call setState synchronously in the effect.
      const id = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(eased * target));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, duration]);

  return value;
}

const ADVICE: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  tint: Tint;
}[] = [
  {
    icon: Lock,
    tint: "brand",
    title: "اترك إعدادات الجهاز كما هي",
    body: "الحماية مربوطة بإعدادات DNS التي أدخلتها   تغييرها أو حذفها يوقف الحماية. اتركها دون تعديل.",
  },
  {
    icon: LayoutDashboard,
    tint: "teal",
    title: "تابع من لوحة التحكم",
    body: "ألقِ نظرة أسبوعية على حسابك لترى ما جرى حجبه ونشاط الجهاز، واطمئن أن كل شيء يعمل.",
  },
  {
    icon: MessageCircleHeart,
    tint: "mint",
    title: "الحوار قبل الحجب",
    body: "الحماية أداة تساندك، لكن توعية أبنائك عن خطر الإنترنت يبقى الأساس.",
  },
  {
    icon: PlusCircle,
    tint: "amber",
    title: "احمِ بقية الأجهزة",
    body: "أضف كل جهاز يستخدمه من تحب   الهاتف والحاسوب والتابلت و خاصة الراوتر   لتكتمل الحماية أينما كان.",
  },
];

export function ActivatedCelebration({ data }: { data: CelebrationData }) {
  const { childName, live, categories, apps, safeSearch, securityCount } = data;

  const fireConfetti = useConfettiCelebration();

  // Flip on after mount so the count-ups animate on the client without any
  // SSR/hydration mismatch (server + first client render both show 0).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const heading = childName ? `حماية ${childName} تعمل الآن` : "الحماية تعمل الآن علي أجهزتك";

  // The colorful stat tiles   only the protections that actually apply.
  const stats = useMemo(
    () =>
      (
        [
          { icon: ShieldCheck, value: categories.length, label: "فئة محجوبة", tint: "brand" },
          { icon: Eye, value: securityCount, label: "طبقة أمان", tint: "mint" },
        ] as const
      ).filter((s) => s.value > 0),
    [categories.length, apps.length, securityCount, safeSearch],
  );

  // One honest headline number: everything working to keep this child safe.
  const totalProtections =
    categories.length + apps.length + securityCount + (safeSearch ? 1 : 0);
  const heroCount = useCountUp(totalProtections, ready, 1300);

  // Spread-the-good: native share sheet when available, clipboard fallback.
  const shareApp = useCallback(async () => {
    const url =
      typeof window !== "undefined" ? window.location.origin : "https://weqaya";
    const payload = {
      title: "وقاية   حماية بيتك من المحتوى الضار",
      text: "فعّلت حماية وقاية على أجهزتي   حماية بسيطة ومجانية من الإباحية والمحتوى الضار. جرّبها لبيتك:",
      url,
    };
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share(payload);
        return;
      }
      await navigator.clipboard.writeText(`${payload.text} ${url}`);
      toast("تم نسخ الرابط   شاركه مع من تحب");
    } catch {
      /* user dismissed the share sheet   nothing to do */
    }
  }, []);

  return (
    <div className="cel-root relative min-h-dvh bg-aurora">
      <CelebrationStyles />

      {/* ── Hero ─────────────────────────────────────── */}
      <header className="relative isolate overflow-hidden px-4 pb-24 pt-8 text-white sm:rounded-b-[3rem] sm:pt-12">
        {/* High-contrast brand wash + soft depth glows. */}
        <div className="cel-hero-wash absolute inset-0 -z-10 bg-linear-to-bl from-[#015591] to-teal-600" />

        {/* Wide, horizontal hero: medallion beside the headline block. */}
        <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-7 text-center md:flex-row md:items-center md:gap-10 md:text-right">
          {/* Signature medallion   draws its own check on load, taps to celebrate. */}
          <div className="shrink-0">
            <ProtectionMedallion onCelebrate={fireConfetti} />
          </div>

          <div className="min-w-0 flex-1">
            <span className="max-sm:hidden cel-rise inline-flex items-center gap-1.5 rounded-full bg-white/25 px-4 py-1.5 text-sm font-bold text-white ring-1 ring-white/50 backdrop-blur">
              <Sparkles className="size-4" />
              {live ? "تم التحقق من التفعيل مباشرةً" : "تم إعداد الحماية بنجاح"}
            </span>

            <h1
              className="cel-rise mt-3 max-sm:mt-0 text-balance text-2xl font-extrabold leading-tight drop-shadow-sm sm:text-4xl lg:text-[2.9rem]"
              style={{ animationDelay: "60ms" }}
            >
              {heading} 
            </h1>

            <p
              className="cel-rise mt-3 max-w-xl text-base leading-8 text-mint-50 sm:text-lg md:mx-0"
              style={{ animationDelay: "120ms" }}
            >
              {live
                ? "رصدنا جهازك متصلًا بالحماية بنجاح. تنفّس الصعداء, من تحب أصبح في أمان."
                : "حمايتك جاهزة وتعمل. سيظهر النشاط هنا بمجرد أن يبدأ الجهاز في التصفّح."}
            </p>

            {/* Trust badges   quiet reassurance about how the protection behaves. */}
            <div
              className="cel-rise mt-5 flex flex-wrap items-center justify-center gap-2.5 md:justify-start"
              style={{ animationDelay: "300ms" }}
            >
              <TrustBadge icon={Clock} text="تعمل ٢٤/٧ تلقائيًا" />
              <TrustBadge icon={RefreshCw} text="تُحدَّث بأحدث التهديدات" />
              <TrustBadge icon={Gauge} text="بلا إبطاء للإنترنت" />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 sm:px-6">
        {/* ── Stat tiles (overlapping the hero) ── */}
        {stats.length > 0 && (
          <section
            className={cn(
              "relative z-10 -mt-16 grid gap-3 sm:gap-4",
              stats.length >= 3 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2",
            )}
          >
            {stats.map((s, i) => (
              <StatTile key={s.label} {...s} run={ready} delay={i * 90} />
            ))}
          </section>
        )}

        {/* ── Two-column body ── */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3 lg:items-start">
          {/* Left: what the protection blocks */}
          <section className="space-y-4 lg:col-span-2">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-800">
              <ShieldCheck className="size-5 text-brand-500" />
              ما الذي تحجبه حمايتك
            </h2>

            {categories.length > 0 && (
              <SettingsBlock
                icon={ShieldCheck}
                title="فئات محجوبة"
                chips={categories}
                tint="brand"
              />
            )}
            {apps.length > 0 && (
              <SettingsBlock
                icon={Ban}
                title="تطبيقات ومواقع محجوبة"
                chips={apps}
                tint="teal"
              />
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <FeatureRow
                icon={SearchCheck}
                on={safeSearch}
                label="البحث الآمن"
                hint="نتائج بحث نظيفة على جوجل ويوتيوب"
              />
              <FeatureRow
                icon={Eye}
                on={securityCount > 0}
                label={`حماية أمنية (${securityCount})`}
                hint="حجب المواقع الخبيثة والتصيّد"
              />
            </div>
          </section>

          {/* Right: protection card + help */}
          <aside className="space-y-4 lg:sticky lg:top-6">

            <div className="flex items-center gap-3 rounded-3xl border border-border bg-white p-5 shadow-soft">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                <Headset className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold text-brand-800">تحتاج مساعدة؟</p>
                <p className="text-xs font-bold text-ink-400">
               فريقنا جاهز للإجابة عن جميع أسئلتك.
                </p>
              </div>
              <a
                href="/help"
                className="shrink-0 rounded-full bg-brand-500 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-600"
              >
                تواصل
              </a>
            </div>
          </aside>
        </div>

        {/* ── Advice ── */}
        <section className="mt-12">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-800">
            <Lightbulb className="size-5 text-amber-500" />
            نصائح لتبقى الحماية فعّالة
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ADVICE.map((a) => {
              const t = TINTS[a.tint];
              return (
                <div
                  key={a.title}
                  className={cn(
                    "group bg-white! rounded-3xl border p-5 text-right shadow-soft transition-transform duration-200 hover:-translate-y-1 hover:shadow-lift",
                    t.card,
                  )}
                >
                  <span
                    className={cn(
                      "flex size-11 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-soft transition-transform duration-200 group-hover:scale-110",
                      t.grad,
                    )}
                  >
                    <a.icon className="size-5" />
                  </span>
                  <p className="mt-3 font-extrabold text-brand-800">{a.title}</p>
                  <p className="mt-1 text-sm leading-7 text-ink-600">{a.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Spread the good (from our mission) ── */}
        <section className="relative mt-12 overflow-hidden rounded-4xl bg-linear-to-tr from-brand-600 to-teal-600 p-6 text-white shadow-lift sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-12 size-64 rounded-full bg-mint-300/20 blur-3xl" />

          <div className="relative flex flex-col items-center gap-5 text-center">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur">
              <HeartHandshake className="size-7 text-mint-100" />
            </span>

            <div>
              <h2 className="text-balance text-2xl font-extrabold leading-snug sm:text-4xl">
                حَمَيْتَ بيتك… فكن سببًا في حماية غيره
              </h2>
              <p className="mx-auto mt-2.5 max-w-md text-pretty text-[15px] leading-7 text-brand-50 sm:text-base sm:leading-8">
                دقيقتان تُجهّز بهما الحماية لصديقٍ أو قريب، وكل أذًى يُحجب عن بيتهم
                بسببك صدقةٌ تجري إليك.
              </p>
            </div>

            {/* Hadith — set apart as a quiet quote card. */}
            <p className="mx-auto flex max-w-md items-start justify-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-[13px] font-bold leading-7 text-mint-100 ring-1 ring-white/15 sm:text-sm">
              <BookOpenText className="mt-1 size-4 shrink-0" />
              <span>
                «مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ» رواه مسلم
              </span>
            </p>

            {/* Actions — stack on mobile, side-by-side from sm. */}
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <ButtonLink
                href="/start"
                variant="white"
                className="group w-full justify-center sm:w-auto"
              >
                <UserPlus className="size-5" />
                جهّز حماية أخرى
              </ButtonLink>
              <button
                type="button"
                onClick={shareApp}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/15 px-6 py-3 text-sm font-bold text-white ring-1 ring-white/30 backdrop-blur transition-transform duration-200 hover:-translate-y-0.5 sm:w-auto"
              >
                <Share2 className="size-5" />
                شارك وقاية
              </button>
            </div>
          </div>
        </section>

        <VolunteerSection className="mt-6" />

        <p className="mt-10 flex items-center justify-center gap-1.5 text-center text-sm font-bold text-ink-400">
          <Heart className="size-4 text-brand-400" strokeWidth={2.5} />
          صُنع بعناية لحماية من تحب
        </p>
      </main>

      {/* ── Sticky onward bar — the one primary action, always in reach ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5">
          <ButtonLink
            href="/dashboard"
            size="md"
            className="group flex-1 justify-center h-10"
          >
            <ShieldCheck className="size-4" />
            تابع حمايتي
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
          </ButtonLink>
          <button
            type="button"
            onClick={fireConfetti}
            aria-label="احتفل من جديد"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-border bg-white text-brand-700 shadow-soft transition-transform hover:-translate-y-0.5 active:scale-95"
          >
            <PartyPopper className="size-5 text-amber-500" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** A small frosted reassurance pill used under the hero. */
function TrustBadge({
  icon: Icon,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>;
  text: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white ring-1 ring-white/25 backdrop-blur">
      <Icon className="size-3.5" />
      {text}
    </span>
  );
}

/* ── Signature medallion ──────────────────────────────
   Two soft pulse rings, a slowly-orbiting conic halo, a floating white core,
   and a checkmark that draws itself on load. Tapping it fires the confetti
   again   a small, delightful "celebrate" affordance. */
function ProtectionMedallion({ onCelebrate }: { onCelebrate: () => void }) {
  return (
    <button
      type="button"
      onClick={onCelebrate}
      aria-label="احتفل من جديد"
      className="cel-medallion group relative mx-auto flex size-24 items-center justify-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-white/60 sm:size-32"
    >
      <span className="absolute size-24 rounded-full bg-white/30 animate-pulse-ring sm:size-32" />
      <span
        className="absolute size-24 rounded-full bg-white/20 animate-pulse-ring sm:size-32"
        style={{ animationDelay: "0.8s" }}
      />
      {/* Orbiting conic halo for a jewel-like shimmer. */}
      <span className="cel-halo absolute size-24 rounded-full opacity-70 sm:size-32" />

      <span className="relative flex size-18 items-center justify-center overflow-hidden rounded-[1.6rem] bg-white text-teal-500 shadow-lift animate-float transition-transform duration-200 group-hover:scale-105 group-active:scale-95 sm:size-24 sm:rounded-[1.9rem]">
        <svg viewBox="0 0 24 24" className="size-10 sm:size-12" fill="none" aria-hidden>
          <path
            d="M20 6 L9 17 L4 12"
            className="cel-check"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
          />
        </svg>
        {/* Light sheen sweeping across the core. */}
        <span className="cel-sheen pointer-events-none absolute inset-0" />
      </span>
    </button>
  );
}

function StatTile({
  icon: Icon,
  value,
  label,
  tint,
  run,
  delay,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: number;
  label: string;
  tint: Tint;
  run: boolean;
  delay: number;
}) {
  const t = TINTS[tint];
  const n = useCountUp(value, run);
  return (
    <div
      className="cel-rise flex flex-col items-center gap-2 rounded-3xl border border-white bg-white/70 backdrop-blur-xl p-4 text-center shadow-soft ring-1 ring-black/[0.03]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-soft",
          t.grad,
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className={cn("text-3xl font-black tabular-nums", t.text)} aria-hidden>
        {n}
      </span>
      <span className="sr-only">{value}</span>
      <span className="text-xs font-bold leading-4 text-ink-500">{label}</span>
    </div>
  );
}

function SettingsBlock({
  icon: Icon,
  title,
  chips,
  tint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  chips: string[];
  tint: Tint;
}) {
  const t = TINTS[tint];
  return (
    <div className={cn("rounded-3xl border p-5 shadow-soft", t.card)}>
      <p className={cn("flex items-center gap-2 text-sm font-bold", t.icon)}>
        <Icon className="size-4" />
        {title}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map((c) => (
          <span
            key={c}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold",
              t.chip,
            )}
          >
            <Check className="size-3.5" strokeWidth={3} />
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

function FeatureRow({
  icon: Icon,
  on,
  label,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  on: boolean;
  label: string;
  hint: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-3xl border p-4 shadow-soft",
        on ? "border-mint-200 bg-mint-50/50" : "border-border bg-white",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-2xl",
          on
            ? "bg-linear-to-br from-mint-400 to-teal-500 text-white"
            : "bg-surface-muted text-ink-400",
        )}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="font-extrabold text-brand-800">{label}</p>
        <p className="truncate text-xs font-bold text-ink-400">{hint}</p>
      </div>
      {on && <Check className="ms-auto size-5 text-mint-600" strokeWidth={3} />}
    </div>
  );
}

/* ── Scoped animations ────────────────────────────────
   Self-contained so the file drops in without touching global CSS or the
   Tailwind config. Every flourish here is disabled under reduced-motion. */
function CelebrationStyles() {
  return (
    <style>{`
      .cel-rise { animation: cel-rise 620ms cubic-bezier(0.22, 1, 0.36, 1) both; }
      @keyframes cel-rise {
        from { opacity: 0; transform: translateY(16px); }
        to   { opacity: 1; transform: translateY(0); }
      }

      .cel-hero-wash {
        background-size: 180% 180%;
        animation: cel-pan 14s ease-in-out infinite;
      }
      @keyframes cel-pan {
        0%   { background-position: 0% 50%; }
        50%  { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }

      .cel-halo {
        background: conic-gradient(from 0deg,
          var(--color-mint-300, #5eead4),
          var(--color-teal-400, #2dd4bf),
          var(--color-brand-400, #a78bfa),
          var(--color-amber-400, #fbbf24),
          var(--color-mint-300, #5eead4));
        filter: blur(10px);
        animation: cel-spin 9s linear infinite;
      }
      @keyframes cel-spin { to { transform: rotate(360deg); } }

      .cel-check {
        stroke-dasharray: 1;
        stroke-dashoffset: 1;
        animation: cel-draw 720ms cubic-bezier(0.65, 0, 0.35, 1) 360ms forwards;
      }
      @keyframes cel-draw { to { stroke-dashoffset: 0; } }

      .cel-sheen {
        background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.85) 50%, transparent 70%);
        transform: translateX(-130%);
        animation: cel-sheen 2.8s ease-in-out 1s infinite;
      }
      @keyframes cel-sheen {
        0%        { transform: translateX(-130%); }
        55%, 100% { transform: translateX(230%); }
      }

      @media (prefers-reduced-motion: reduce) {
        .cel-root .cel-rise { animation: none; opacity: 1; transform: none; }
        .cel-root .cel-hero-wash,
        .cel-root .cel-halo,
        .cel-root .cel-sheen { animation: none; }
        .cel-root .cel-check { stroke-dashoffset: 0; animation: none; }
      }
    `}</style>
  );
}