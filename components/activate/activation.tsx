"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ArrowLeft,
  PartyPopper,
  CircleHelp,
  Copy,
  CheckCheck,
  Headset,
  ZoomIn,
  Images,
  X,
  Wifi,
  MonitorSmartphone,
  Clock,
  ListChecks,
  LayoutGrid,
} from "lucide-react";
import { Icon } from "@/components/icon";
import { LogoMark } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { recordActivation, checkActivation } from "@/app/actions";
import type { DeviceGuide } from "@/lib/guides";
import type { ActivationCheck } from "@/lib/protection-status";
import { cn } from "@/lib/utils";

/**
 * Activation is a calm, one-thing-at-a-time wizard, tuned for people who are not
 * technical (and often older): pick a device, then follow ONE big step at a time
 * — large text, large pictures, one obvious button. Nothing is shown all at once,
 * so there's nothing to feel lost in.
 *
 * Flow:  choose device  →  step 1 … step N (per device)  →  verify  →  celebrate
 *
 * The final step differs by setup:
 *  • Any personal device (phone/computer) bound to the NextDNS profile → we can
 *    watch its heartbeat and AUTO-detect the moment protection goes live, then
 *    show a rich, celebratory summary and send them to their dashboard.
 *  • Router-only → nothing to poll, so we keep the manual "did a site get
 *    blocked?" self-check.
 */
export function Activation({
  token,
  guides,
  nextDnsId = null,
}: {
  token: string;
  guides: DeviceGuide[];
  nextDnsId?: string | null;
}) {
  // Non-router devices bind to the personal NextDNS profile — those are the ones
  // whose live activity we can detect automatically.
  const router = useRouter();

  const [done, setDone] = useState<Record<string, boolean[]>>(() =>
    Object.fromEntries(guides.map((g) => [g.device, g.steps.map(() => false)])),
  );

  // Every device is offered, but progress is measured against the ones the
  // person actually picked (all of them, for older answers with no pick).
  const picked = guides.filter((g) => g.chosen);
  const core = picked.length > 0 ? picked : guides;
  const others = picked.length > 0 ? guides.filter((g) => !g.chosen) : [];

  // The devices we wait to see come alive: the ones they worked on, else the
  // ones they picked. (The router never binds the profile, so it's excluded.)
  const touched = guides.filter((g) => done[g.device].some(Boolean));
  const autoLabels = (touched.length > 0 ? touched : core)
    .filter((g) => g.device !== "router")
    .map((g) => g.label);
  const canAutoDetect = Boolean(nextDnsId) && autoLabels.length > 0;
  const [view, setView] = useState<"setup" | "verify" | "detect" | "success">(
    "setup",
  );
  // A step's screenshots open full-screen; the lightbox keeps the whole set so
  // the person can page through this step's images while zoomed in.
  const [zoom, setZoom] = useState<{ images: string[]; index: number } | null>(
    null,
  );
  // Which device is being set up right now. `null` shows the device chooser; a
  // single-device journey skips the chooser and starts on its first step.
  const [chosen, setChosen] = useState<number | null>(
    guides.length === 1 ? 0 : null,
  );
  const [stepIndex, setStepIndex] = useState(0);
  // The user's explicit "I've set up every device I care about" attestation —
  // the gate that unlocks the final verify/apply action.
  const [confirmed, setConfirmed] = useState(false);

  const allComplete = core.every((g) => done[g.device].every(Boolean));
  // At least one device fully finished its tutorial — enough to let the user
  // confirm (they may only care about some devices). Once every device is done
  // the attestation is implied, so the checkbox is auto-checked and locked.
  const anyComplete = guides.some((g) => done[g.device].every(Boolean));
  const readyToApply = allComplete || confirmed;
  // How many devices are fully set up — drives the chooser's progress overview.
  const devicesDone = core.filter((g) => done[g.device].every(Boolean)).length;

  function scrollUp() {
    requestAnimationFrame(() =>
      window.scrollTo({ top: 0, behavior: "smooth" }),
    );
  }

  // Open a device's guide, resuming at its first unfinished step.
  function openDevice(i: number) {
    const first = done[guides[i].device].findIndex((c) => !c);
    setChosen(i);
    setStepIndex(first === -1 ? 0 : first);
    scrollUp();
  }

  // The single primary action: tick this step, then move on. On the last step we
  // return to the chooser (more devices) or head to the verify screen.
  function finishStep() {
    if (chosen === null) return;
    const g = guides[chosen];
    setDone((d) => {
      const arr = [...d[g.device]];
      arr[stepIndex] = true;
      return { ...d, [g.device]: arr };
    });
    if (stepIndex < g.steps.length - 1) {
      setStepIndex(stepIndex + 1);
    } else if (guides.length > 1) {
      setChosen(null);
    } else {
      setView(canAutoDetect ? "detect" : "verify");
    }
    scrollUp();
  }

  function prevStep() {
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
      scrollUp();
    }
  }

  function backToChooser() {
    setChosen(null);
    scrollUp();
  }

  function renderDevice(g: DeviceGuide) {
    const total = g.steps.length;
    const count = done[g.device].filter(Boolean).length;
    const complete = count === total;
    const started = count > 0 && !complete;
    return (
      <button
        key={g.device}
        type="button"
        onClick={() => openDevice(guides.indexOf(g))}
        className={cn(
          "group relative flex w-full items-center gap-4 overflow-hidden rounded-3xl border-2 p-4 text-right shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.99] sm:gap-5 sm:p-5",
          complete
            ? "border-mint-300 bg-mint-50/60"
            : "border-border bg-white hover:border-brand-300",
        )}
      >
        {/* Status spine on the leading (right) edge. */}
        <span
          className={cn(
            "absolute inset-y-0 right-0 w-1.5 transition-colors",
            complete
              ? "bg-mint-400"
              : started
                ? "bg-brand-400"
                : "bg-transparent",
          )}
        />

        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-2xl transition-colors sm:size-16",
            complete
              ? "bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-soft"
              : "bg-brand-50 text-brand-600 group-hover:bg-brand-100",
          )}
        >
          {complete ? (
            <CheckCheck className="size-6 sm:size-8" />
          ) : (
            <Icon name={g.icon} className="size-6 sm:size-8" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-extrabold text-brand-800 sm:text-xl">
              {g.label}
            </span>
            {complete && (
              <span className="rounded-full bg-mint-100 px-2.5 py-0.5 text-xs font-extrabold text-mint-700">
                جاهز ✓
              </span>
            )}
            {started && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-700">
                قيد الإعداد
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-bold text-ink-400">
            <span className="inline-flex items-center gap-1">
              <ListChecks className="size-4" />
              <span className="font-latin">{total}</span> خطوات
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-4" />
              حوالي <span className="font-latin">{g.minutes}</span>{" "}
              دقيقة
            </span>
          </div>
        </div>

        {/* Trailing action — a clear per-device CTA, not a bare arrow. */}
        {complete ? (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mint-400 text-white shadow-soft">
            <Check className="size-5" strokeWidth={3} />
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-500 px-4 py-2.5 text-sm font-bold text-white shadow-soft transition-colors group-hover:bg-brand-600">
            {started ? "أكمل" : "أحمي هذا الجهاز"}
            <ChevronLeft className="size-4" />
          </span>
        )}
      </button>
    );
  }

  if (view === "success") return <SuccessScreen />;

  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-aurora">
      {/* Decorative backdrop — fills the wide side gutters with soft, living
          brand color and a faint grid, so the page feels rich, not empty.
          Purely cosmetic: behind the content and non-interactive. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="bg-grid absolute inset-0 opacity-60" />
        <div className="animate-float absolute -right-32 -top-24 size-[26rem] rounded-full bg-mint-300/25 blur-3xl" />
        <div className="absolute -left-40 top-[22%] size-[32rem] rounded-full bg-teal-300/20 blur-3xl" />
        <div
          className="animate-float absolute -right-40 top-[55%] size-[28rem] rounded-full bg-brand-200/25 blur-3xl"
          style={{ animationDelay: "2.5s" }}
        />
        <div className="absolute -left-32 top-[80%] size-[30rem] rounded-full bg-mint-200/25 blur-3xl" />
        <div className="absolute -bottom-40 left-1/2 size-[44rem] -translate-x-1/2 rounded-full bg-brand-300/12 blur-3xl" />
      </div>

      {zoom && (
        <Lightbox
          images={zoom.images}
          index={zoom.index}
          onIndex={(index) => setZoom((z) => (z ? { ...z, index } : z))}
          onClose={() => setZoom(null)}
        />
      )}

      {view === "detect" ? (
        <main className="mx-auto max-w-2xl px-4 pb-14 pt-6 sm:px-6">
          <DetectScreen
            token={token}
            deviceLabels={autoLabels}
            onDetected={() => {
              // Off to the rich, dedicated celebration page (it re-reads the live
              // protection state server-side).
              router.push(`/activate/success?a=${token}`);
            }}
            onManual={() => {
              // Can't poll (no key / unreachable) — hand off to the manual check.
              setView("verify");
              scrollUp();
            }}
            onBack={() => {
              setView("setup");
              scrollUp();
            }}
          />
        </main>
      ) : view === "verify" ? (
        <main className="mx-auto max-w-2xl px-4 pb-14 pt-6 sm:px-6">
          <VerifyScreen
            onSuccess={() => setView("success")}
            onBack={() => {
              setView("setup");
              scrollUp();
            }}
          />
        </main>
      ) : chosen === null ? (
        /* ── Device chooser ─────────────────────────────── */
        <main className="mx-auto max-w-3xl px-4 pb-14 pt-6 sm:px-6">
          {/* Hero */}
          <div className="text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-4 py-1.5 text-sm font-bold text-mint-700">
              <ShieldCheck className="size-4" />
              تفعيل حمايتك
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-brand-800 sm:mt-4 sm:text-4xl">
              أي جهاز تريد حمايته؟
            </h1>
            <p className="mx-auto mt-2 max-w-md text-base leading-7 text-ink-500 sm:mt-3 sm:text-lg sm:leading-8">
              اختر جهازًا لتبدأ. سنرشدك خطوة بخطوة بالصور, الأمر أسهل مما تتوقّع.
            </p>
          </div>

          {/* Devices */}
          <div className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
                <MonitorSmartphone className="size-5 text-brand-500" />
                أجهزتك
              </h2>
              <span className="text-sm font-bold text-ink-400">
                <span className="font-latin">{devicesDone}</span> /{" "}
                <span className="font-latin">{core.length}</span> جاهز
              </span>
            </div>
            <div className="space-y-3">
              {core.map((g) => renderDevice(g))}
            </div>
          </div>

          {/* Everything else we can guide them through — a new laptop, the
              home router — without having to redo the questionnaire. */}
          {others.length > 0 && (
            <div className="mt-8">
              <div className="mb-3">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
                  <LayoutGrid className="size-5 text-brand-500" />
                  أجهزة أخرى
                </h2>
                <p className="mt-1 text-sm leading-6 text-ink-500">
                  عندك جهاز آخر؟ نفس الحماية تعمل عليه أيضًا — اختره واتبع الخطوات.
                </p>
              </div>
              <div className="space-y-3">
                {others.map((g) => renderDevice(g))}
              </div>
            </div>
          )}

          {/* Progress + confirmation — moved BELOW the devices. Ticking it (or
              finishing every device) flips the whole card to a success state and
              unlocks the activate button. */}
          <label
            className={cn(
              "mt-7 flex items-center gap-4 rounded-3xl border-2 p-5 shadow-soft transition-all sm:gap-5 sm:p-6",
              !anyComplete
                ? "cursor-not-allowed border-border bg-white/80"
                : readyToApply
                  ? "cursor-pointer border-mint-400 bg-mint-50/80 shadow-glow"
                  : "cursor-pointer border-border bg-white hover:border-mint-300",
            )}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={readyToApply}
              disabled={!anyComplete || allComplete}
              onChange={() => setConfirmed((v) => !v)}
            />
            <ProgressRing value={devicesDone} total={core.length} />
            <div className="min-w-0 flex-1">
              <div className="text-lg font-extrabold text-brand-800 sm:text-xl">
                {allComplete
                  ? "كل أجهزتك جاهزة 🎉"
                  : `${devicesDone} من ${core.length} أجهزة جاهزة`}
              </div>
              <p className="mt-1 text-sm leading-6 text-ink-500">
                {!anyComplete
                  ? "اختر جهازًا من الأعلى وابدأ الإعداد المُوجّه."
                  : readyToApply
                    ? "ممتاز! اضغط زر التفعيل بالأسفل لتشغيل الحماية."
                    : "أكمل باقي الأجهزة، أو أكّد جاهزيتك من الخيار بالأسفل."}
              </p>
              {/* The attestation row — reflects and toggles the hidden checkbox. */}
              <div className="mt-3 flex items-center gap-2.5 border-t border-border/70 pt-3">
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-md border-2 transition-all",
                    readyToApply
                      ? "border-mint-500 bg-mint-500 text-white"
                      : "border-ink-300 text-transparent",
                  )}
                >
                  <Check className="size-4" strokeWidth={3} />
                </span>
                <span className="text-[13px] font-bold leading-5 text-brand-800 sm:text-sm">
                  {anyComplete
                    ? "طبّقت الحماية على كل الأجهزة التي أريد حمايتها"
                    : "أكمل إعداد جهاز واحد على الأقل لتفعيل هذا الخيار"}
                </span>
              </div>
            </div>
          </label>

          <div className="mx-auto mt-6 flex max-w-md flex-col gap-3">
            <button
              type="button"
              disabled={!readyToApply}
              onClick={() => {
                setView(canAutoDetect ? "detect" : "verify");
                scrollUp();
              }}
              className="group relative inline-flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(120deg,var(--color-brand-500),var(--color-teal-400)_55%,var(--color-mint-400))] bg-size-[200%_auto] px-6 py-3 text-lg font-semibold text-white shadow-[0_12px_30px_-12px_rgba(76,160,168,0.85)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-right hover:shadow-[0_16px_38px_-12px_rgba(76,160,168,0.95)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none"
            >
              {/* Shine sweep on hover */}
              <span className="text-lg pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
              <ShieldCheck className="relative size-5 shrink-0" />
              <span className="relative">
                {canAutoDetect ? "تأكيد تفعيل الحماية" : "تحقّق من حمايتي الآن"}
              </span>
            </button>

            <Link
              href={`/help?a=${token}`}
              className="mt-1 inline-flex items-center justify-center gap-2 self-center rounded-full px-5 py-2.5 text-sm font-bold text-ink-500 transition-colors hover:bg-white hover:text-brand-700"
            >
              <Headset className="size-4" />
              لم تستطِع؟ دع فريقنا يفعّلها لك
            </Link>
          </div>
        </main>
      ) : (
        /* ── One-step-at-a-time wizard ──────────────────── */
        <Wizard
          guide={guides[chosen]}
          stepIndex={stepIndex}
          multiDevice={guides.length > 1}
          token={token}
          onNext={finishStep}
          onPrev={prevStep}
          onChangeDevice={backToChooser}
          onZoom={(images, index) => setZoom({ images, index })}
        />
      )}
    </div>
  );
}

/* ── Circular progress ring for the device-chooser overview ─────── */

function ProgressRing({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? value / total : 0;
  const r = 26;
  const circ = 2 * Math.PI * r;
  return (
    <div className="relative flex size-16 shrink-0 items-center justify-center">
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth={7}
          style={{ stroke: "var(--color-brand-100)" }}
        />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct)}
          style={{
            stroke: "var(--color-mint-400)",
            transition: "stroke-dashoffset 0.7s ease",
          }}
        />
      </svg>
      <span className="absolute font-latin text-base font-extrabold text-brand-700">
        {Math.round(pct * 100)}%
      </span>
    </div>
  );
}

/* ── The step wizard: big picture, big words, one button ─────────── */

function Wizard({
  guide,
  stepIndex,
  multiDevice,
  token,
  onNext,
  onPrev,
  onChangeDevice,
  onZoom,
}: {
  guide: DeviceGuide;
  stepIndex: number;
  multiDevice: boolean;
  token: string;
  onNext: () => void;
  onPrev: () => void;
  onChangeDevice: () => void;
  onZoom: (images: string[], index: number) => void;
}) {
  const total = guide.steps.length;
  const step = guide.steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === total - 1;

  return (
    <main className="mx-auto max-w-2xl px-4 pb-36 pt-6 sm:px-6">
      {/* Where am I? — device + a way back to the chooser. */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-bold text-brand-700">
          <span className="flex size-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Icon name={guide.icon} className="size-5" />
          </span>
          {guide.label}
        </div>
        {multiDevice && (
          <button
            type="button"
            onClick={onChangeDevice}
            className="rounded-full px-3 py-1.5 text-sm font-bold text-ink-400 transition-colors hover:bg-white hover:text-brand-600"
          >
            تغيير الجهاز
          </button>
        )}
      </div>

      {/* Big, unmistakable progress. */}
      <div className="mt-5 text-center">
        <div className="font-latin text-base font-extrabold text-brand-600">
          الخطوة {stepIndex + 1} من {total}
        </div>
        <div className="mx-auto mt-2 flex max-w-sm gap-1.5">
          {guide.steps.map((_, d) => (
            <span
              key={d}
              className={cn(
                "h-2.5 flex-1 rounded-full transition-all",
                d < stepIndex
                  ? "bg-mint-400"
                  : d === stepIndex
                    ? "bg-brand-500"
                    : "bg-brand-100",
              )}
            />
          ))}
        </div>
      </div>

      {/* The one step in focus. */}
      <div className="mt-6 animate-fade-up rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-8">
        {isFirst && guide.intro.length > 0 && (
          <p className="mb-6 rounded-2xl bg-brand-50 p-4 text-base leading-8 text-brand-800">
            {guide.intro}
          </p>
        )}

        <div className="flex items-start gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-500 font-latin text-xl font-extrabold text-white shadow-soft sm:size-12 sm:text-2xl">
            {stepIndex + 1}
          </span>
          <p className="pt-1 text-xl font-bold leading-9 text-ink-800 sm:text-2xl sm:leading-10">
            <StepText text={step.detail} values={guide.values} />
          </p>
        </div>

        {step.screenshots && step.screenshots.length > 0 && (
          <StepShots
            images={step.screenshots}
            stepNumber={stepIndex + 1}
            onZoom={(index) => onZoom(step.screenshots!, index)}
          />
        )}
      </div>

      {/* Quiet, on-demand help for this device. */}
      {guide.troubleshooting.length > 0 && (
        <details className="group mt-4 rounded-2xl border border-border bg-white/70 px-5 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-brand-700">
            <span className="inline-flex items-center gap-2">
              <CircleHelp className="size-5" />
              واجهت مشكلة في هذه الخطوة؟
            </span>
            <ChevronDown className="size-5 text-teal-500 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-3 space-y-3 border-t border-border/60 pt-3">
            {guide.troubleshooting.map((t) => (
              <div key={t.q}>
                <p className="font-bold text-brand-800">{t.q}</p>
                <p className="mt-1 text-sm leading-7 text-ink-500">
                  <StepText text={t.a} values={guide.values} />
                </p>
              </div>
            ))}
            <Link
              href={`/help?a=${token}`}
              className="inline-flex items-center gap-2 text-sm font-bold text-brand-600"
            >
              <Headset className="size-4" />
              ما زلت عالقًا؟ اطلب مساعدتنا
            </Link>
          </div>
        </details>
      )}

      {/* Sticky action bar — always in reach at the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto max-w-2xl">
          {/* Plain-language bridge: the step is done ON the device, THEN confirmed
              here — the one thing a non-technical user most often misses. */}
          <p className="mb-2.5 text-center text-sm font-bold leading-6 text-ink-500">
            نفّذ الخطوة على جهازك أولًا، ثم اضغط{" "}
            <span className="text-mint-600">«تم»</span>
          </p>
          <div className="flex items-center gap-3">
            {!isFirst && (
              <button
                type="button"
                onClick={onPrev}
                aria-label="الرجوع للخطوة السابقة"
                className="inline-flex shrink-0 items-center justify-center gap-1 rounded-full border-2 border-border bg-white px-5 py-4 text-base font-bold text-ink-600 transition-all hover:border-brand-200 active:scale-[0.98]"
              >
                <ChevronRight className="size-5" />
                رجوع
              </button>
            )}
            <button
              type="button"
              onClick={onNext}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-mint-500 px-6 py-4 text-lg font-extrabold text-white shadow-glow transition-all hover:bg-mint-600 active:scale-[0.98]"
            >
              <Check className="size-6 shrink-0" strokeWidth={3} />
              {isLast ? "تم! أنهيت هذا الجهاز" : "تم، الخطوة التالية"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ── Step detail text: inline [[icons]] and {{tap-to-copy}} values ── */

function StepText({
  text,
  values,
}: {
  text: string;
  values?: Record<string, string>;
}) {
  return (
    <>
      {text.split(/(\[\[[^\]]+\]\]|\{\{[^}]+\}\})/g).map((part, i) => {
        if (!part) return null;
        if (part.startsWith("[[") && part.endsWith("]]")) {
          return (
            <span
              key={i}
              className="mx-1 inline-flex size-8 items-center justify-center rounded-lg bg-brand-50 align-middle text-brand-600"
            >
              <Icon name={part.slice(2, -2)} className="size-5" />
            </span>
          );
        }
        if (part.startsWith("{{") && part.endsWith("}}")) {
          const key = part.slice(2, -2);
          return <InlineCopy key={i} value={values?.[key] ?? key} />;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

/* ── Inline, tap-to-copy DNS value (sits within the step text) ─────── */

function InlineCopy({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast("تم النسخ");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable — the value is still visible to copy manually.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`نسخ ${value}`}
      className={cn(
        "mx-1 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 align-middle font-latin text-[0.95em] font-semibold transition-colors",
        copied
          ? "border-mint-300 bg-mint-50 text-mint-700"
          : "border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100",
      )}
    >
      <span dir="ltr">{value}</span>
      {copied ? (
        <Check className="size-3.5" strokeWidth={3} />
      ) : (
        <Copy className="size-3.5" />
      )}
    </button>
  );
}

/* ── Step screenshots ─────────────────────────────────────
 * Big and stacked, in order — never hidden behind a carousel, so a step with
 * several pictures shows all of them plainly. A clear "picture N" badge labels
 * each, and any image taps open full-screen (Lightbox) for a closer look. */

function StepShots({
  images,
  stepNumber,
  onZoom,
}: {
  images: string[];
  stepNumber: number;
  onZoom: (index: number) => void;
}) {
  const many = images.length > 1;
  return (
    <div className="mt-6 space-y-4">
      {many && (
        <p className="flex items-center gap-2 text-base font-bold text-brand-700">
          <Images className="size-5 shrink-0" />
          اتبع الصور بالترتيب —{" "}
          <span className="font-latin">{images.length}</span> صور لهذه الخطوة
        </p>
      )}
      {images.map((img, d) => (
        <div key={img}>
          {many && (
            <div className="mb-1.5 flex items-center gap-2 font-bold text-ink-500">
              <span className="flex size-7 items-center justify-center rounded-full bg-brand-100 font-latin text-sm font-extrabold text-brand-700">
                {d + 1}
              </span>
              الصورة {d + 1}
            </div>
          )}
          <button
            type="button"
            onClick={() => onZoom(d)}
            className="group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl border-2 border-border bg-white shadow-soft transition hover:border-brand-300"
            aria-label={`تكبير صورة الخطوة ${stepNumber}${many ? ` — ${d + 1}` : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img}
              alt={`الخطوة ${stepNumber}${many ? ` — صورة ${d + 1}` : ""}`}
              loading="lazy"
              className="mx-auto max-h-[62vh] w-full object-contain"
            />
            <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ink-900/75 px-3 py-1.5 text-sm font-bold text-white">
              <ZoomIn className="size-4" />
              اضغط للتكبير
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}

/* ── Full-screen image viewer (with paging for multi-shot steps) ───── */

function Lightbox({
  images,
  index,
  onIndex,
  onClose,
}: {
  images: string[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const many = images.length > 1;
  const step = (delta: number) =>
    onIndex((index + delta + images.length) % images.length);

  // Keyboard: Esc closes; arrows page (RTL — left goes forward).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") step(1);
      else if (e.key === "ArrowRight") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, images.length]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="عرض الصورة مكبّرة"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/85 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="إغلاق"
        className="absolute right-4 top-4 inline-flex size-11 items-center justify-center rounded-full bg-white/90 text-ink-800 shadow-soft transition hover:bg-white"
      >
        <X className="size-5" />
      </button>

      {many && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label="الصورة التالية"
            className="absolute left-3 top-1/2 inline-flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-800 shadow-lift transition hover:bg-white active:scale-95 sm:left-6"
          >
            <ChevronLeft className="size-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label="الصورة السابقة"
            className="absolute right-3 top-1/2 inline-flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-800 shadow-lift transition hover:bg-white active:scale-95 sm:right-6"
          >
            <ChevronRight className="size-6" />
          </button>
        </>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={images[index]}
        alt="صورة الخطوة مكبّرة"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] max-w-full rounded-2xl border border-white/20 shadow-lg"
      />

      {many && (
        <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2">
          {images.map((img, d) => (
            <button
              key={img}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onIndex(d);
              }}
              aria-label={`اذهب إلى الصورة ${d + 1}`}
              aria-current={d === index}
              className={cn(
                "h-2.5 rounded-full transition-all",
                d === index ? "w-6 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Verify (honest, guided self-check) ───────────── */

function VerifyScreen({
  onSuccess,
  onBack,
}: {
  onSuccess: () => void;
  onBack: () => void;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="mx-auto max-w-xl animate-fade-up py-6 text-center">
      <div className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-white shadow-lift">
        <ShieldCheck className="size-8 text-teal-500" />
      </div>
      <h1 className="mt-6 text-3xl font-extrabold text-brand-800">
        لنتأكد أن الحماية تعمل
      </h1>
      <p className="mx-auto mt-3 max-w-md text-ink-500">
        اختبار بسيط: افتح تبويبًا جديدًا وحاول زيارة موقع تعرف أنه من النوع الذي
        طلبت حجبه. إن مُنعت من الوصول أو ظهرت صفحة حظر — فحمايتك تعمل بنجاح.
      </p>

      <div className="mt-8 rounded-3xl border border-border bg-white p-6 text-right shadow-soft">
        <p className="font-bold text-brand-800">ماذا حدث عند المحاولة؟</p>
        <div className="mt-4 grid gap-3">
          <button
            type="button"
            onClick={onSuccess}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-mint-400 px-6 py-4 font-bold text-brand-900 shadow-soft transition-all hover:bg-mint-500 active:scale-[0.98]"
          >
            <Check className="size-5" strokeWidth={3} />
            مُنعت من الوصول — الحماية تعمل!
          </button>
          <button
            type="button"
            onClick={() => setFailed(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-border bg-white px-6 py-4 font-bold text-ink-600 transition-colors hover:border-brand-200"
          >
            ما زال الموقع يفتح
          </button>
        </div>

        {failed && (
          <div className="mt-4 animate-fade-up rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-800">
            <p className="font-bold">نصائح سريعة:</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              <li>أعد تشغيل الجهاز أو الراوتر بعد حفظ الإعدادات.</li>
              <li>تأكد أنك أدخلت الأرقام في الجهاز الصحيح المتصل بالإنترنت.</li>
              <li>امسح ذاكرة التخزين المؤقت للمتصفح ثم جرّب مجددًا.</li>
              <li>ما زالت المشكلة؟ اطلب مساعدتنا وسنكمل الإعداد عنك.</li>
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/help"
                className="rounded-full bg-brand-500 px-4 py-2 text-xs font-bold text-white"
              >
                اطلب المساعدة
              </Link>
              <button
                type="button"
                onClick={onBack}
                className="rounded-full bg-white px-4 py-2 text-xs font-bold text-brand-600 ring-1 ring-border"
              >
                راجع الخطوات
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onBack}
        className="mt-6 text-sm font-bold text-ink-400 hover:text-brand-600"
      >
        العودة للخطوات
      </button>
    </div>
  );
}

/* ── Success celebration ──────────────────────────── */

function SuccessScreen() {
  // Best-effort: mark this journey as activated for admin analytics. Runs once
  // on mount — never during render, since the server action revalidates the
  // router (a state update that must not happen while rendering).
  useEffect(() => {
    const id = window.sessionStorage.getItem("weqaya:aid");
    if (id) {
      window.sessionStorage.removeItem("weqaya:aid");
      void recordActivation(id);
    }
  }, []);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
      <div className="relative flex size-32 items-center justify-center">
        <div className="absolute size-32 rounded-full bg-mint-300/40 animate-pulse-ring" />
        <div
          className="absolute size-32 rounded-full bg-teal-400/30 animate-pulse-ring"
          style={{ animationDelay: "0.8s" }}
        />
        <div className="relative flex size-24 items-center justify-center rounded-3xl bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-lift animate-float">
          <PartyPopper className="size-12" />
        </div>
      </div>

      <h1 className="mt-10 text-balance text-3xl font-extrabold text-brand-800 sm:text-4xl">
        مبارك! أنت محمي الآن 🎉
      </h1>
      <p className="mx-auto mt-3 max-w-md text-lg text-ink-500">
        أصبح إنترنتك أكثر أمانًا لك ولعائلتك. أحسنت — لقد أتممت الخطوة الأهم.
      </p>

      <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
        <ButtonLink href="/register" size="lg" className="group">
          <ShieldCheck className="size-5" />
          احفظ حمايتك بحساب مجاني
          <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
        </ButtonLink>
        <ButtonLink href="/" variant="outline" size="lg">
          العودة للرئيسية
        </ButtonLink>
      </div>
      <p className="mt-5 max-w-sm text-sm text-ink-400">
        بحساب مجاني تحفظ إعداداتك، وتتابع حالة حمايتك، وتصلك تذكيرات ونصائح.
      </p>
    </div>
  );
}

/* ── Live activation detection (personal devices) ─── */

/**
 * A calm, positive "we're watching for your device" screen. It quietly polls the
 * NextDNS heartbeat every few seconds and, the instant the just-configured device
 * resolves its first query, hands the live snapshot to `onDetected`. If we can't
 * poll at all (no API key / unreachable), it falls back to the manual check.
 */
function DetectScreen({
  token,
  deviceLabels,
  onDetected,
  onManual,
  onBack,
}: {
  token: string;
  deviceLabels: string[];
  onDetected: () => void;
  onManual: () => void;
  onBack: () => void;
}) {
  const [elapsed, setElapsed] = useState(0);

  // Keep the latest callbacks without restarting the poll loop each render.
  const onDetectedRef = useRef(onDetected);
  const onManualRef = useRef(onManual);
  useEffect(() => {
    onDetectedRef.current = onDetected;
    onManualRef.current = onManual;
  });

  // The polling loop: warm up briefly, then probe until protection goes live.
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      let res: ActivationCheck;
      try {
        res = await checkActivation(token);
      } catch {
        // Transient network hiccup — try again shortly.
        if (alive) timer = setTimeout(poll, 5000);
        return;
      }
      if (!alive) return;
      if (!res.ok) {
        onManualRef.current();
        return;
      }
      if (res.activated) {
        onDetectedRef.current();
        return;
      }
      timer = setTimeout(poll, 4000);
    }

    timer = setTimeout(poll, 2500);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [token]);

  // A one-second tick drives the "taking a moment" reassurance.
  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const slow = elapsed >= 14;
  const deviceName = deviceLabels[0] ?? "جهازك";

  return (
    <div className="mx-auto max-w-xl animate-fade-up py-4 text-center sm:py-6">
      {/* Brand loader — the Weqaya shield inside a living, scanning halo with a
          spinning progress ring, so waiting feels active and reassuring. */}
      <div className="relative mx-auto flex size-28 items-center justify-center sm:size-36">
        <span className="absolute size-28 rounded-full bg-teal-300/25 animate-pulse-ring sm:size-36" />
        <span
          className="absolute size-28 rounded-full bg-brand-300/20 animate-pulse-ring sm:size-36"
          style={{ animationDelay: "1.1s" }}
        />
        <span className="absolute size-24 rounded-full border-[3px] border-brand-100 border-t-teal-500 animate-spin-slow sm:size-32" />
        <span className="relative flex size-[4.25rem] items-center justify-center rounded-full bg-white shadow-lift animate-float sm:size-24">
          <LogoMark className="h-9 w-auto sm:h-12" />
        </span>
      </div>

      <h1 className="mt-7 text-2xl font-extrabold text-brand-800 sm:mt-9 sm:text-3xl">
        {slow ? "اقتربنا من الانتهاء" : "نُفعّل حمايتك الآن"}
      </h1>
      <p className="mx-auto mt-3 max-w-md px-2 text-[15px] leading-7 text-ink-500 sm:text-base sm:leading-8">
        {slow
          ? `افتح أي موقع أو تطبيق على ${deviceName} — أول اتصال يُشعل الحماية، وسنكتشفه فورًا.`
          : "ابقَ على هذه الصفحة لحظات — نتأكّد الآن من وصول الحماية إلى جهازك ونُحكم إحاطته بها. لا حاجة لأي إجراء منك."}
      </p>

      {/* Safety reassurance — quiet, present the whole time. */}
      <p className="mx-auto mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 sm:text-sm">
        <ShieldCheck className="size-4 text-teal-500" />
        اتصالك وبياناتك محمية طوال الوقت
      </p>

      {deviceLabels.length > 0 && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {deviceLabels.map((label) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-brand-700 shadow-soft ring-1 ring-border"
            >
              <MonitorSmartphone className="size-4 text-brand-400" />
              {label}
            </span>
          ))}
        </div>
      )}

      {/* Live "listening" strip. */}
      <div className="mt-7 inline-flex items-center gap-2.5 mx-4 rounded-full bg-mint-50 px-5 py-2.5 text-sm font-bold text-mint-700 ring-1 ring-mint-200">
        <span className="relative flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint-500/70" />
          <span className="relative inline-flex size-2.5 rounded-full bg-mint-500" />
        </span>
        نستمع لأول نشاط من جهازك…
      </div>

      {/* After a short wait, a gentle nudge + escape hatches. */}
      {slow && (
        <div className="mt-7 animate-fade-up rounded-3xl border border-border bg-white p-5 text-right shadow-soft">
          <p className="flex items-center gap-2 font-bold text-brand-800">
            <Wifi className="size-4 text-brand-500" />
            لم يظهر نشاط بعد؟
          </p>
          <ul className="mt-3 list-inside list-disc space-y-1.5 text-sm leading-7 text-ink-600">
            <li>
              تصفّح أي موقع على <b>{deviceName}</b> لتوليد أول اتصال.
            </li>
            <li>تأكّد أن الجهاز متصل بالإنترنت وأنك حفظت الإعدادات.</li>
            <li>قد يستغرق ظهور النشاط دقيقة بعد إعادة تشغيل الجهاز.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onManual}
              className="rounded-full bg-brand-500 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-600"
            >
              أتحقّق يدويًا بدلًا من ذلك
            </button>
            <Link
              href="/help"
              className="rounded-full bg-white px-4 py-2 text-xs font-bold text-brand-600 ring-1 ring-border transition-colors hover:border-brand-200"
            >
              اطلب المساعدة
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onBack}
        className="mt-6 text-sm font-bold text-ink-400 hover:text-brand-600"
      >
        العودة للخطوات
      </button>
    </div>
  );
}

