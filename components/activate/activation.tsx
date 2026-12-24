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
  Headset,
  ZoomIn,
  Images,
  X,
  Wifi,
  MonitorSmartphone,
} from "lucide-react";
import { Icon } from "@/components/icon";
import { LogoMark } from "@/components/ui/logo";
import { PageHeader, Panel, Pill, btn, num } from "@/components/app-ui/kit";
import { ShieldFace } from "@/components/dashboard/shield-face";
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
  name,
  workedBefore = false,
  openOn,
}: {
  token: string;
  guides: DeviceGuide[];
  nextDnsId?: string | null;
  /** «حماية عمر», when it's one of the reader's own. */
  name?: string;
  /** It has run before: this is a fix or one more device, not a start. */
  workedBefore?: boolean;
  /** Start on this device's steps: the home checklist links straight to one. */
  openOn?: string;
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
  // ones they picked. (The router and TV steps never bind the profile, so they're excluded.)
  const touched = guides.filter((g) => done[g.device].some(Boolean));
  const autoLabels = (touched.length > 0 ? touched : core)
    .filter((g) => g.device !== "router" && g.device !== "tv")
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
  const [chosen, setChosen] = useState<number | null>(() => {
    const asked = guides.findIndex((g) => g.device === openOn);
    return asked >= 0 ? asked : guides.length === 1 ? 0 : null;
  });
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
      <li key={g.device}>
        <button
          type="button"
          onClick={() => openDevice(guides.indexOf(g))}
          className="flex w-full items-center gap-3.5 px-4 py-4 text-start transition-colors hover:bg-surface-muted sm:px-5"
        >
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl",
              complete ? "bg-mint-100 text-mint-700" : "bg-brand-50 text-brand-600",
            )}
          >
            <Icon name={g.icon} className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-base font-extrabold text-brand-800 sm:text-lg">{g.label}</span>
              {complete && <Pill tone="good">جاهز</Pill>}
              {started && <Pill tone="wait">لم يكتمل</Pill>}
            </span>
            <span className="mt-0.5 block text-sm leading-6 text-ink-600">
              {stepsWord(total)}
              <span className="hidden sm:inline">، </span>
              <span className="block sm:inline">حوالي {minutesWord(g.minutes)}</span>
            </span>
          </span>
          {/* Looks like a button; the whole row is the target. */}
          <span className={btn(complete ? "outline" : g.chosen === false ? "outline" : "soft", "shrink-0 px-3.5 sm:px-5")}>
            {complete ? "راجعه" : started ? "أكمل" : "احمِ هذا الجهاز"}
          </span>
        </button>
      </li>
    );
  }

  if (view === "success") return <SuccessScreen />;

  return (
    <>
      {zoom && (
        <Lightbox
          images={zoom.images}
          index={zoom.index}
          onIndex={(index) => setZoom((z) => (z ? { ...z, index } : z))}
          onClose={() => setZoom(null)}
        />
      )}

      {view === "detect" ? (
        <main className="mx-auto max-w-2xl px-4 pb-16 pt-6 sm:px-6">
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
        <main className="mx-auto max-w-2xl px-4 pb-16 pt-6 sm:px-6">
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
        <main className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
          <PageHeader
            title={name ? `تركيب ${name}` : "تركيب الحماية"}
            desc="اختر الجهاز الذي تريد حمايته، وسنرشدك خطوة بخطوة."
          />

          <Panel
            title="أجهزتك"
            action={
              devicesDone > 0 && (
                <span className="shrink-0 pt-1 text-sm text-ink-600">
                  {num(devicesDone)} من {num(core.length)} جاهز
                </span>
              )
            }
            flush
          >
            <ul className="divide-y divide-border border-t border-border">{core.map((g) => renderDevice(g))}</ul>
          </Panel>

          {/* Progress and confirmation. Ticking it (or finishing every device)
              unlocks the check. Someone whose protection already ran came back for
              one device, so an empty count would only look like starting over. */}
          {(!workedBefore || anyComplete) && (
            <div className="mt-5 rounded-2xl border border-border bg-white p-5 shadow-soft sm:mt-6">
              <h2 className="text-lg font-extrabold text-brand-800">
                {allComplete ? "كل أجهزتك جاهزة" : anyComplete ? `${num(devicesDone)} من ${num(core.length)} جاهز` : "بعد التركيب"}
              </h2>
              <p className="mt-0.5 text-sm leading-6 text-ink-600">
                {!anyComplete
                  ? "أكمل خطوات جهاز واحد على الأقل، ثم نتحقّق معًا أن الحماية تعمل."
                  : readyToApply
                    ? "بقي أن نتحقّق أن الحماية تعمل."
                    : "أكمل باقي الأجهزة، أو أكّد أنك انتهيت."}
              </p>
              {anyComplete && !allComplete && (
                <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-ink-300 px-4 py-2 text-sm font-bold leading-6 text-ink-700 has-checked:border-brand-500 has-checked:bg-brand-50 has-checked:text-brand-800">
                  <input type="checkbox" className="size-5 shrink-0 accent-brand-500" checked={confirmed} onChange={() => setConfirmed((v) => !v)} />
                  ركّبت الحماية على كل الأجهزة التي أريد حمايتها
                </label>
              )}
              <button
                type="button"
                disabled={!readyToApply}
                onClick={() => {
                  setView(canAutoDetect ? "detect" : "verify");
                  scrollUp();
                }}
                className={btn("primary", "mt-4 min-h-12 w-full text-base disabled:bg-ink-200 disabled:text-ink-600 disabled:opacity-100 sm:w-auto sm:px-8")}
              >
                <ShieldCheck className="size-5" />
                تحقّق من حمايتي الآن
              </button>
            </div>
          )}

          {/* Everything else we can guide them through — a new laptop, the
              home router — without having to redo the questionnaire. */}
          {others.length > 0 && (
            <Panel title="أجهزة أخرى" desc="الحماية تعمل عليها أيضًا. اختر الجهاز واتبع خطواته." flush className="mt-5 sm:mt-6">
              <ul className="divide-y divide-border border-t border-border">{others.map((g) => renderDevice(g))}</ul>
            </Panel>
          )}

          <p className="mt-5 flex flex-wrap items-center gap-x-2 text-sm text-ink-600">
            <Headset className="size-4.5 text-ink-500" />
            التركيب صعب عليك؟
            <Link href={`/help?a=${token}`} className={textLink}>
              نركّبها معك
            </Link>
          </p>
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
    </>
  );
}

const textLink = "inline-flex min-h-11 items-center font-bold text-brand-600 underline underline-offset-4 hover:text-brand-800";

const stepsWord = (n: number) => (n === 1 ? "خطوة واحدة" : n === 2 ? "خطوتان" : `${num(n)} ${n <= 10 ? "خطوات" : "خطوة"}`);
const minutesWord = (n: number) => (n === 1 ? "دقيقة" : n === 2 ? "دقيقتين" : `${num(n)} ${n <= 10 ? "دقائق" : "دقيقة"}`);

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
        <h1 className="flex min-w-0 items-center gap-2.5 text-lg font-extrabold text-brand-800">
          <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Icon name={guide.icon} className="size-5" />
          </span>
          {guide.label}
        </h1>
        {multiDevice && (
          <button
            type="button"
            onClick={onChangeDevice}
            className={btn("outline", "px-4")}
          >
            تغيير الجهاز
          </button>
        )}
      </div>

      {/* Big, unmistakable progress. */}
      <div className="mt-5 text-center">
        <div className="font-bold text-brand-700">
          الخطوة {num(stepIndex + 1)} من {num(total)}
        </div>
        <div className="mx-auto mt-2 flex max-w-sm gap-1.5">
          {guide.steps.map((_, d) => (
            <span
              key={d}
              className={cn(
                "h-2 flex-1 rounded-full transition-colors",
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
      <div className="mt-5 rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-8">
        {isFirst && guide.intro.length > 0 && (
          <p className="mb-6 rounded-xl bg-brand-50 p-4 text-base leading-8 text-brand-800">
            {guide.intro}
          </p>
        )}

        <div className="flex items-start gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-500 text-lg font-extrabold text-white sm:size-12 sm:text-xl">
            {num(stepIndex + 1)}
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
        <details className="group mt-4 rounded-2xl border border-border bg-white px-5 shadow-soft">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden text-brand-700">
            <span className="inline-flex items-center gap-2">
              <CircleHelp className="size-5" />
              واجهت مشكلة في هذه الخطوة؟
            </span>
            <ChevronDown className="size-5 text-teal-500 transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-4 border-t border-border py-4">
            {guide.troubleshooting.map((t) => (
              <div key={t.q}>
                <p className="font-bold text-brand-800">{t.q}</p>
                <p className="mt-1 text-sm leading-7 text-ink-700">
                  <StepText text={t.a} values={guide.values} />
                </p>
              </div>
            ))}
            <Link
              href={`/help?a=${token}`}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-600 underline underline-offset-4"
            >
              <Headset className="size-4" />
              ما زلت عالقًا؟ اطلب مساعدتنا
            </Link>
          </div>
        </details>
      )}

      {/* Sticky action bar — always in reach at the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white px-4 py-3">
        <div className="mx-auto max-w-2xl">
          {/* Plain-language bridge: the step is done ON the device, THEN confirmed
              here — the one thing a non-technical user most often misses. */}
          <p className="mb-2.5 text-center text-sm font-bold leading-6 text-ink-700">
            نفّذ الخطوة على جهازك أولًا، ثم اضغط «تم»
          </p>
          <div className="flex items-center gap-3">
            {!isFirst && (
              <button
                type="button"
                onClick={onPrev}
                aria-label="الرجوع للخطوة السابقة"
                className={btn("outline", "min-h-13 shrink-0 px-4 text-base")}
              >
                <ChevronRight className="size-5" />
                رجوع
              </button>
            )}
            <button
              type="button"
              onClick={onNext}
              className={btn("primary", "min-h-13 flex-1 px-3 text-base")}
            >
              <Check className="size-5 shrink-0" strokeWidth={3} />
              {isLast ? "تم، أنهيت هذا الجهاز" : "تم، الخطوة التالية"}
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
          {images.length === 2 ? "صورتان" : `${num(images.length)} صور`} لهذه الخطوة، بالترتيب
        </p>
      )}
      {images.map((img, d) => (
        <div key={img}>
          {many && (
            <div className="mb-1.5 flex items-center gap-2 font-bold text-ink-700">
              <span className="flex size-7 items-center justify-center rounded-full bg-brand-100 text-sm font-extrabold text-brand-700">
                {num(d + 1)}
              </span>
              الصورة {num(d + 1)}
            </div>
          )}
          <button
            type="button"
            onClick={() => onZoom(d)}
            className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-border bg-white transition-colors hover:border-brand-300"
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
    <div className="mx-auto max-w-xl py-4 text-center">
      <ShieldFace mood="happy" className="mx-auto h-auto w-20" />
      <h1 className="mt-5 text-balance text-2xl font-extrabold text-brand-800 sm:text-3xl">
        لنتأكد أن الحماية تعمل
      </h1>
      <p className="mx-auto mt-2 max-w-md leading-7 text-ink-600">
        افتح من الجهاز نفسه موقعًا من النوع الذي طلبت حجبه. إن لم يفتح، أو ظهرت صفحة
        حجب، فالحماية تعمل.
      </p>

      <div className="mt-7 rounded-2xl border border-border bg-white p-5 text-start shadow-soft">
        <p className="font-bold text-brand-800">ماذا حدث عند المحاولة؟</p>
        <div className="mt-4 grid gap-3">
          <button
            type="button"
            onClick={onSuccess}
            className={btn("primary", "min-h-13 text-base")}
          >
            <Check className="size-5" strokeWidth={3} />
            لم يفتح، الحماية تعمل
          </button>
          <button
            type="button"
            onClick={() => setFailed(true)}
            className={btn("outline", "min-h-13 text-base")}
          >
            ما زال الموقع يفتح
          </button>
        </div>

        {failed && (
          <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            <p className="font-bold">جرّب هذا:</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              <li>أعد تشغيل الجهاز أو الراوتر بعد حفظ الإعدادات.</li>
              <li>تأكد أنك أدخلت الأرقام في الجهاز الصحيح المتصل بالإنترنت.</li>
              <li>أغلق المتصفح وافتحه، ثم جرّب مرة أخرى.</li>
              <li>ما زال يفتح؟ اطلب المساعدة ونكمل التركيب معك.</li>
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/help"
                className={btn("outline")}
              >
                اطلب المساعدة
              </Link>
              <button
                type="button"
                onClick={onBack}
                className={btn("outline")}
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
        className="mx-auto mt-4 block min-h-11 px-4 text-sm font-bold text-ink-600 hover:text-brand-700"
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
    <div className="flex min-h-[80dvh] flex-col items-center justify-center px-4 py-10 text-center">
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
        مبارك، الحماية تعمل
      </h1>
      <p className="mx-auto mt-3 max-w-md text-lg leading-8 text-ink-600">
        أتممت الخطوة الأهم. يمكنك متابعتها وتغيير ما تحجبه من «حماياتي».
      </p>

      <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
        <Link href="/dashboard" className={btn("primary", "min-h-12 px-8 text-base")}>
          افتح حماياتي
          <ArrowLeft className="size-5" />
        </Link>
      </div>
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
    <div className="mx-auto max-w-xl py-4 text-center sm:py-6">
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
        {slow ? "ما زلنا ننتظر أول نشاط" : "نتحقّق من الحماية"}
      </h1>
      <p className="mx-auto mt-3 max-w-md px-2 leading-7 text-ink-600">
        {slow
          ? `افتح أي موقع على ${deviceName}، وسننتقل وحدنا إلى الخطوة التالية عندما يظهر النشاط.`
          : "اترك هذه الصفحة مفتوحة، وافتح أي موقع من الجهاز الذي ركّبت عليه الحماية."}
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
      <div className="mt-7 inline-flex items-center gap-2.5 mx-4 rounded-full bg-mint-50 px-5 py-2.5 text-sm font-bold text-mint-800 ring-1 ring-mint-200">
        <span className="relative flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint-500/70" />
          <span className="relative inline-flex size-2.5 rounded-full bg-mint-500" />
        </span>
        في انتظار أول نشاط
      </div>

      {/* After a short wait, a gentle nudge + escape hatches. */}
      {slow && (
        <div className="mt-7 rounded-2xl border border-border bg-white p-5 text-start shadow-soft">
          <p className="flex items-center gap-2 font-bold text-brand-800">
            <Wifi className="size-4 text-brand-500" />
            لم يظهر نشاط بعد؟
          </p>
          <ul className="mt-3 list-inside list-disc space-y-1.5 text-sm leading-7 text-ink-700">
            <li>
              افتح أي موقع على <b>{deviceName}</b>.
            </li>
            <li>تأكّد أن الجهاز متصل بالإنترنت وأنك حفظت الإعدادات.</li>
            <li>قد يستغرق ظهور النشاط دقيقة بعد إعادة تشغيل الجهاز.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onManual}
              className={btn("primary")}
            >
              سأتحقّق بنفسي
            </button>
            <Link
              href="/help"
              className={btn("outline")}
            >
              اطلب المساعدة
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onBack}
        className="mx-auto mt-4 block min-h-11 px-4 text-sm font-bold text-ink-600 hover:text-brand-700"
      >
        العودة للخطوات
      </button>
    </div>
  );
}

