"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  Clock,
  ShieldCheck,
  ArrowLeft,
  PartyPopper,
  CircleHelp,
  Copy,
  CheckCheck,
} from "lucide-react";
import { Icon } from "@/components/icon";
import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { CopyField } from "@/components/result/copy-field";
import { recordActivation } from "@/app/actions";
import type { DeviceGuide } from "@/lib/guides";
import { DEVICE_LANGUAGE_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

/** What the always-visible reference box shows. Either or both may be present:
 *  a personal NextDNS profile (for individual devices) and/or a standard
 *  provider (for the router, or the whole setup when NextDNS isn't used). */
export interface ActivationReference {
  nextDns: { id: string; doh: string; dot: string } | null;
  provider: { name: string; ipv4: [string, string]; doh?: string } | null;
  /** True when `provider` is specifically the router's resolver in a split setup. */
  providerIsRouter: boolean;
}

export function Activation({
  token,
  guides,
  reference,
}: {
  token: string;
  guides: DeviceGuide[];
  reference: ActivationReference;
}) {
  const [tab, setTab] = useState(0);
  const [done, setDone] = useState<Record<string, boolean[]>>(() =>
    Object.fromEntries(guides.map((g) => [g.device, g.steps.map(() => false)])),
  );
  const [view, setView] = useState<"setup" | "verify" | "success">("setup");

  const guide = guides[tab];

  // Resolve a {{token}} to its value using THIS guide's values (NextDNS devices
  // and the router carry different DNS). Unknown tokens fall back to the literal.
  function tokenValue(key: string) {
    return guide.values?.[key] ?? key;
  }

  // Render a step's detail template inline: plain text, [[icons]], and
  // {{copyable}} values — each placed exactly where the words mention it.
  function renderDetail(text: string) {
    return text
      .split(/(\[\[[^\]]+\]\]|\{\{[^}]+\}\})/g)
      .map((part, i) => {
        if (!part) return null;
        if (part.startsWith("[[") && part.endsWith("]]")) {
          return (
            <span
              key={i}
              className="mx-1 inline-flex size-6 items-center justify-center rounded-md bg-brand-50 align-middle text-brand-600"
            >
              <Icon name={part.slice(2, -2)} className="size-4" />
            </span>
          );
        }
        if (part.startsWith("{{") && part.endsWith("}}")) {
          return <InlineCopy key={i} value={tokenValue(part.slice(2, -2))} />;
        }
        return <span key={i}>{part}</span>;
      });
  }

  function toggle(device: string, i: number) {
    setDone((d) => {
      const next = [...d[device]];
      next[i] = !next[i];
      return { ...d, [device]: next };
    });
  }

  const guideDoneCount = done[guide.device].filter(Boolean).length;
  const guideComplete = guideDoneCount === guide.steps.length;
  const allComplete = guides.every((g) => done[g.device].every(Boolean));

  if (view === "success") return <SuccessScreen />;

  return (
    <div className="min-h-dvh bg-aurora">
      <header className="sticky top-0 z-40 border-b border-white/40 glass">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link
            href={`/result?a=${token}`}
            className="rounded-full px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            العودة للتوصية
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-24 pt-10 sm:px-6">
        {view === "setup" ? (
          <>
            <div className="text-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-4 py-1.5 text-sm font-bold text-mint-700">
                <ShieldCheck className="size-4" />
                تفعيل حمايتك
              </span>
              <h1 className="mt-4 text-3xl font-extrabold text-brand-800 sm:text-4xl">
                لنفعّل حمايتك خطوة بخطوة
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-lg text-ink-500">
                اتبع الدليل الخاص بكل جهاز. كل ما تحتاجه من أرقام ومعرّفات موجود
                دائمًا بالأسفل وقابل للنسخ.
              </p>
            </div>

            {/* Split-setup explainer — only when devices run a personal profile */}
            {/* {reference.nextDns && reference.providerIsRouter && (
              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 p-4 text-sm leading-6 text-brand-700">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal-500" />
                <span>
                  أجهزتك الشخصية تستخدم <b>ملف حمايتك المخصّص</b> بكل ما اخترت
                  حجبه، بينما يستخدم <b>الراوتر</b> مزوّدًا سريعًا بلا حدود
                  استخدام — لأنه يخدم كل المنزل معًا.
                </span>
              </div>
            )} */}

            {/* DNS reference — always visible */}
            {/* <div className="mt-6 grid gap-4 md:grid-cols-2">
              {reference.nextDns && (
                <div className="rounded-3xl border border-border bg-white p-5 shadow-soft">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold text-teal-700">
                    <ShieldCheck className="size-4" />
                    ملف حمايتك المخصّص (لأجهزتك)
                  </div>
                  <div className="grid gap-3">
                    <CopyField label="معرّف الملف" value={reference.nextDns.id} />
                    <CopyField
                      label="اسم مضيف DNS الخاص (أندرويد)"
                      value={reference.nextDns.dot}
                    />
                    <CopyField
                      label="DNS عبر HTTPS"
                      value={reference.nextDns.doh}
                    />
                  </div>
                </div>
              )}
              {reference.provider && (
                <div className="rounded-3xl border border-border bg-white p-5 shadow-soft">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold text-brand-700">
                    <Copy className="size-4" />
                    {reference.providerIsRouter
                      ? `أرقام الراوتر — ${reference.provider.name}`
                      : `أرقام الحماية — ${reference.provider.name}`}
                  </div>
                  <div className="grid gap-3">
                    <CopyField
                      label="الأساسي (IPv4)"
                      value={reference.provider.ipv4[0]}
                    />
                    <CopyField
                      label="الاحتياطي (IPv4)"
                      value={reference.provider.ipv4[1]}
                    />
                    {reference.provider.doh && (
                      <CopyField
                        label="DNS عبر HTTPS"
                        value={reference.provider.doh}
                      />
                    )}
                  </div>
                </div>
              )}
            </div> */}

            {/* Device tabs */}
            {guides.length > 1 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {guides.map((g, i) => {
                  const complete = done[g.device].every(Boolean);
                  return (
                    <button
                      key={g.device}
                      type="button"
                      onClick={() => setTab(i)}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition-all",
                        i === tab
                          ? "border-brand-500 bg-brand-500 text-white shadow-soft"
                          : "border-border bg-white text-ink-600 hover:border-brand-200",
                      )}
                    >
                      {complete ? (
                        <CheckCheck className="size-4" />
                      ) : (
                        <Icon name={g.icon} className="size-4" />
                      )}
                      {g.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Active guide */}
            <div key={guide.device} className="mt-6 animate-fade-up">
              <div className="rounded-3xl border border-border bg-white p-6 shadow-soft sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                      <Icon name={guide.icon} className="size-6" />
                    </span>
                    <div>
                      <h2 className="text-xl font-extrabold text-brand-800">
                        إعداد {guide.label}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-sm text-ink-400">
                          <Clock className="size-3.5" />~{guide.minutes} دقائق
                        </span>
                        {guide.language && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-600">
                            الأزرار بـ{DEVICE_LANGUAGE_LABELS[guide.language]}
                          </span>
                        )}
                        {guide.nextDns && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700">
                            <ShieldCheck className="size-3" />
                            حماية مخصّصة
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="font-latin text-sm font-bold text-brand-600">
                    {guideDoneCount}/{guide.steps.length}
                  </span>
                </div>

                <p className="mt-4 leading-7 text-ink-500">{guide.intro}</p>

                {/* Progress */}
                <div className="mt-5 h-1.5 w-full rounded-full bg-brand-100">
                  <div
                    className="h-full rounded-full bg-linear-to-l from-mint-300 to-teal-400 transition-all duration-500"
                    style={{
                      width: `${(guideDoneCount / guide.steps.length) * 100}%`,
                    }}
                  />
                </div>

                {/* Steps */}
                <ol className="mt-6 space-y-3">
                  {guide.steps.map((step, i) => {
                    const checked = done[guide.device][i];
                    return (
                      <li
                        key={i}
                        className={cn(
                          "rounded-2xl border-2 p-4 transition-all sm:p-5",
                          checked
                            ? "border-mint-200 bg-mint-50/50"
                            : "border-border bg-white",
                        )}
                      >
                        <div className="flex items-start gap-4 text-right">
                          <span
                            className={cn(
                              "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border-2 font-latin text-sm font-bold transition-all",
                              checked
                                ? "border-mint-400 bg-mint-400 text-white"
                                : "border-ink-200 text-ink-400",
                            )}
                          >
                            {checked ? <Check className="size-4" strokeWidth={3} /> : i + 1}
                          </span>
                          <div className="flex-1">
                            <p
                              className={cn(
                                "text-lg font-bold",
                                checked ? "text-mint-800" : "text-brand-800",
                              )}
                            >
                              {step.title}
                            </p>
                            <p className="mt-1.5 text-[15px] leading-8 text-ink-600">
                              {renderDetail(step.detail)}
                            </p>
                            {step.screenshot && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={step.screenshot}
                                alt={step.title}
                                loading="lazy"
                                className="mt-3 w-full max-w-sm rounded-xl border border-border shadow-soft"
                              />
                            )}
                          </div>
                        </div>

                        <div className="mt-3 flex justify-end">
                          <button
                            type="button"
                            onClick={() => toggle(guide.device, i)}
                            aria-pressed={checked}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold transition-all active:scale-95",
                              checked
                                ? "bg-mint-400 text-brand-900 shadow-soft"
                                : "border-2 border-border bg-white text-ink-500 hover:border-mint-300 hover:text-mint-700",
                            )}
                          >
                            <Check className="size-4" strokeWidth={3} />
                            تم
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>

                {/* Troubleshooting */}
                {guide.troubleshooting.length > 0 && (
                  <div className="mt-6 border-t border-border pt-5">
                    <div className="mb-2 flex items-center gap-2 text-sm font-bold text-ink-500">
                      <CircleHelp className="size-4" />
                      واجهت مشكلة؟
                    </div>
                    {guide.troubleshooting.map((t) => (
                      <details key={t.q} className="group border-b border-border/60 py-2 last:border-0">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1.5 font-bold text-brand-700">
                          {t.q}
                          <ChevronDown className="size-4 text-teal-500 transition-transform group-open:rotate-180" />
                        </summary>
                        <p className="pb-2 pt-1 text-sm leading-6 text-ink-500">{t.a}</p>
                      </details>
                    ))}
                  </div>
                )}
              </div>

              {/* Next-device or verify prompt */}
              <div className="mt-6 flex flex-col items-center gap-3">
                {guideComplete && tab < guides.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setTab(tab + 1)}
                    className="inline-flex items-center gap-2 rounded-full bg-brand-500 px-7 py-3 font-bold text-white shadow-soft transition-all hover:bg-brand-600 active:scale-[0.98]"
                  >
                    التالي: {guides[tab + 1].label}
                    <ArrowLeft className="size-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setView("verify")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-7 py-3 font-bold transition-all active:scale-[0.98]",
                    allComplete
                      ? "bg-mint-400 text-brand-900 shadow-glow hover:bg-mint-500"
                      : "bg-white text-brand-600 shadow-soft hover:shadow-card",
                  )}
                >
                  <ShieldCheck className="size-5" />
                  {allComplete ? "تحقّق من الحماية الآن" : "أنهيت الإعداد — تحقّق من الحماية"}
                </button>
              </div>
            </div>
          </>
        ) : (
          <VerifyScreen
            onSuccess={() => setView("success")}
            onBack={() => setView("setup")}
          />
        )}
      </main>
    </div>
  );
}

/* ── Inline, tap-to-copy DNS value (sits within the step text) ─────── */

function InlineCopy({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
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
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-mint-400 px-6 py-4 font-bold text-brand-900 shadow-soft transition-all hover:bg-mint-500 active:scale-[0.98]"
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
