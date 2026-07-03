"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, Check, ArrowLeft, ShieldCheck } from "lucide-react";
import { QUESTIONS } from "@/lib/questionnaire";
import type {
  Answers,
  BlockCategory,
  Device,
  DeviceLanguage,
  WindowsVersion,
} from "@/lib/types";
import { DEVICE_LANGUAGE_LABELS, WINDOWS_VERSION_LABELS } from "@/lib/types";
import { APP_SERVICES, needsNextDns } from "@/lib/nextdns";
import { encodeAnswers } from "@/lib/answers";
import { Logo } from "@/components/ui/logo";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";
import type { Question } from "@/lib/questionnaire";

type Draft = Record<string, string | string[]>;

/** A step in the flow: a static question, the apps step, or the languages step. */
type Phase =
  | { kind: "question"; question: Question }
  | { kind: "apps" }
  | { kind: "languages" };

export function Questionnaire() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({});
  // NextDNS customization — which apps to block, plus two simple protections.
  const [apps, setApps] = useState<string[]>([]);
  const [safeSearch, setSafeSearch] = useState(true);
  const [blockBypass, setBlockBypass] = useState(true);
  // Interface language per device, and the Windows version — captured in the
  // languages step so guides name buttons the way the user sees them.
  const [langs, setLangs] = useState<Partial<Record<Device, DeviceLanguage>>>({});
  const [winVersion, setWinVersion] = useState<WindowsVersion>("win11");
  const [computing, setComputing] = useState(false);

  const blockSel = (Array.isArray(draft.block) ? draft.block : []) as BlockCategory[];
  const selectedDevices = (
    Array.isArray(draft.devices) ? draft.devices : []
  ) as Device[];
  const langDevices = selectedDevices.filter((d) => d !== "router");
  const hasWindows = selectedDevices.includes("windows");

  // Whether the block choices call for a personal NextDNS profile (app blocking).
  const showApps = needsNextDns(blockSel);
  const hasLangStep = langDevices.length > 0;

  // Build the ordered flow. The apps step slots in right after "ما الذي تريد
  // حجبه؟"; the languages step is appended once devices are known.
  const phases = useMemo<Phase[]>(() => {
    const list: Phase[] = [];
    for (const q of QUESTIONS) {
      list.push({ kind: "question", question: q });
      if (q.id === "block" && showApps) list.push({ kind: "apps" });
    }
    if (hasLangStep) list.push({ kind: "languages" });
    return list;
  }, [showApps, hasLangStep]);

  const totalSteps = phases.length;
  const phase = phases[Math.min(step, totalSteps - 1)];
  const question = phase?.kind === "question" ? phase.question : undefined;

  const progress = ((step + (computing ? 1 : 0)) / totalSteps) * 100;

  const current = question ? draft[question.id] : undefined;
  const selectedValues = useMemo(
    () => (Array.isArray(current) ? current : current ? [current] : []),
    [current],
  );

  // Device meta (label + icon) for the languages step, from the devices question.
  const deviceMeta = useMemo(() => {
    const q = QUESTIONS.find((x) => x.id === "devices");
    const map: Record<string, { label: string; icon: string }> = {};
    q?.options.forEach((o) => {
      map[o.value] = { label: o.label, icon: o.icon };
    });
    return map;
  }, []);

  const effLang = (d: Device): DeviceLanguage => langs[d] ?? "ar";

  const canProceed =
    phase?.kind === "question"
      ? question!.type === "multi"
        ? selectedValues.length >= (question!.min ?? 1)
        : selectedValues.length >= 1
      : true; // apps + languages steps are always skippable/answered by defaults

  function goNext() {
    if (step < totalSteps - 1) setStep((s) => s + 1);
    else finish();
  }

  function goBack() {
    if (step > 0) setStep((s) => s - 1);
  }

  function setDeviceLang(device: Device, lang: DeviceLanguage) {
    setLangs((prev) => ({ ...prev, [device]: lang }));
  }

  function toggleApp(id: string) {
    setApps((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id],
    );
  }

  function select(value: string) {
    if (!question) return;
    if (question.type === "single") {
      setDraft((d) => ({ ...d, [question.id]: value }));
      // Gentle auto-advance for single-select — feels effortless.
      window.setTimeout(() => setStep((s) => (s < totalSteps - 1 ? s + 1 : s)), 260);
    } else {
      setDraft((d) => {
        const existing = Array.isArray(d[question.id])
          ? (d[question.id] as string[])
          : [];
        const next = existing.includes(value)
          ? existing.filter((v) => v !== value)
          : [...existing, value];
        return { ...d, [question.id]: next };
      });
    }
  }

  function finish() {
    setComputing(true);

    const deviceLanguages: Partial<Record<Device, DeviceLanguage>> = {};
    for (const d of langDevices) deviceLanguages[d] = effLang(d);

    const answers: Answers = {
      audience: draft.audience as Answers["audience"],
      block: blockSel,
      priority: draft.priority as Answers["priority"],
      tech: draft.tech as Answers["tech"],
      devices: selectedDevices,
      ...(langDevices.length > 0 ? { deviceLanguages } : {}),
      ...(hasWindows ? { windowsVersion: winVersion } : {}),
      ...(showApps ? { apps, safeSearch, blockBypass } : {}),
    };

    const token = encodeAnswers(answers);

    // Sign-up is the gate: the account is created *with* this assessment, the
    // personal NextDNS profile is provisioned under the person's name, and only
    // then do we show the result. (Already-signed-in users are finalized and
    // forwarded automatically by the register page.)
    window.setTimeout(() => router.push(`/register?a=${token}`), 500);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-aurora">
      {/* Top bar: logo + progress */}
      <header className="sticky top-0 z-10 border-b border-white/40 glass">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <span className="font-latin text-sm font-bold text-ink-500">
            {Math.min(step + 1, totalSteps)}
            <span className="mx-1 text-ink-300">/</span>
            {totalSteps}
          </span>
        </div>
        <div className="h-1 w-full bg-brand-100">
          <div
            className="h-full rounded-l-full bg-linear-to-l from-mint-300 to-teal-400 transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      {computing ? (
        <ComputingScreen provisioning={showApps && langDevices.length > 0} />
      ) : (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-14">
          {phase?.kind === "apps" ? (
            <AppsStep
              apps={apps}
              toggleApp={toggleApp}
              safeSearch={safeSearch}
              setSafeSearch={setSafeSearch}
              blockBypass={blockBypass}
              setBlockBypass={setBlockBypass}
            />
          ) : phase?.kind === "languages" ? (
            <div key="device-languages" className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
                لغة أجهزتك
              </span>
              <h1 className="mt-4 text-3xl font-extrabold leading-snug tracking-tight text-brand-800 sm:text-4xl">
                بأي لغة تظهر أجهزتك؟
              </h1>
              <p className="mt-2 text-lg text-ink-500">
                سنعرض خطوات الإعداد بأسماء الأزرار كما تراها تمامًا على كل جهاز.
              </p>

              <div className="mt-8 space-y-3.5">
                {langDevices.map((device) => {
                  const meta = deviceMeta[device];
                  return (
                    <div
                      key={device}
                      className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-border bg-white p-4 shadow-soft"
                    >
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                        <Icon name={meta?.icon ?? "HelpCircle"} className="size-6" />
                      </span>
                      <span className="flex-1 font-bold text-brand-800">
                        {meta?.label ?? device}
                      </span>
                      <div
                        role="group"
                        aria-label={`لغة ${meta?.label ?? device}`}
                        className="flex shrink-0 gap-1 rounded-full bg-surface-muted p-1"
                      >
                        {(["ar", "en"] as DeviceLanguage[]).map((lang) => {
                          const active = effLang(device) === lang;
                          return (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => setDeviceLang(device, lang)}
                              aria-pressed={active}
                              className={cn(
                                "rounded-full px-4 py-1.5 text-sm font-bold transition-all",
                                active
                                  ? "bg-teal-400 text-white shadow-soft"
                                  : "text-ink-500 hover:text-brand-600",
                              )}
                            >
                              {DEVICE_LANGUAGE_LABELS[lang]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {hasWindows && (
                <div className="mt-9">
                  <h2 className="text-lg font-extrabold text-brand-800">
                    أي إصدار ويندوز تستخدم؟
                  </h2>
                  <p className="mt-1 text-ink-500">
                    تختلف خطوات الإعداد قليلًا بين الإصدارين — سنعرض لك الدليل المناسب.
                  </p>
                  <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                    {(
                      ["win11", "win10", "win8", "win7"] as WindowsVersion[]
                    ).map((version) => {
                      const active = winVersion === version;
                      return (
                        <button
                          key={version}
                          type="button"
                          onClick={() => setWinVersion(version)}
                          aria-pressed={active}
                          className={cn(
                            "group flex items-center gap-4 rounded-2xl border-2 bg-white p-4 text-right transition-all duration-200",
                            active
                              ? "border-teal-400 shadow-glow"
                              : "border-border shadow-soft hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors",
                              active
                                ? "bg-teal-400 text-white"
                                : "bg-brand-50 text-brand-500 group-hover:bg-brand-100",
                            )}
                          >
                            <Icon name="Monitor" className="size-6" />
                          </span>
                          <span className="flex-1 font-bold text-brand-800">
                            {WINDOWS_VERSION_LABELS[version]}
                          </span>
                          <span
                            className={cn(
                              "flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                              active
                                ? "border-teal-400 bg-teal-400 text-white"
                                : "border-ink-200 text-transparent",
                            )}
                          >
                            <Check className="size-4" strokeWidth={3} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            question && (
              <div key={question.id} className="animate-fade-up">
                <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
                  {question.eyebrow}
                </span>
                <h1 className="mt-4 text-3xl font-extrabold leading-snug tracking-tight text-brand-800 sm:text-4xl">
                  {question.title}
                </h1>
                <p className="mt-2 text-lg text-ink-500">{question.subtitle}</p>

                <div className="mt-8 grid gap-3.5 sm:grid-cols-2">
                  {question.options.map((option) => {
                    const isSelected = selectedValues.includes(option.value);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => select(option.value)}
                        aria-pressed={isSelected}
                        className={cn(
                          "group flex items-center gap-4 rounded-2xl border-2 bg-white p-4 text-right transition-all duration-200",
                          isSelected
                            ? "border-teal-400 shadow-glow"
                            : "border-border shadow-soft hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors",
                            isSelected
                              ? "bg-teal-400 text-white"
                              : "bg-brand-50 text-brand-500 group-hover:bg-brand-100",
                          )}
                        >
                          <Icon name={option.icon} className="size-6" />
                        </span>
                        <span className="flex-1">
                          <span className="block font-bold text-brand-800">
                            {option.label}
                          </span>
                          {option.description && (
                            <span className="mt-0.5 block text-sm text-ink-500">
                              {option.description}
                            </span>
                          )}
                        </span>
                        <span
                          className={cn(
                            "flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                            isSelected
                              ? "border-teal-400 bg-teal-400 text-white"
                              : "border-ink-200 text-transparent",
                          )}
                        >
                          <Check className="size-4" strokeWidth={3} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )
          )}

          {/* Controls */}
          <div className="mt-auto flex items-center justify-between pt-10">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-ink-500 transition-colors hover:bg-white/70 hover:text-brand-600 disabled:pointer-events-none disabled:opacity-0"
            >
              <ArrowRight className="size-4" />
              السابق
            </button>

            <button
              type="button"
              onClick={goNext}
              disabled={!canProceed}
              className="inline-flex items-center gap-2 rounded-full bg-brand-500 px-7 py-3 text-[15px] font-bold text-white shadow-soft transition-all hover:bg-brand-600 hover:shadow-card active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
            >
              {step === totalSteps - 1 ? (
                <>
                  <ShieldCheck className="size-5" />
                  أنشئ حسابك وشاهد توصيتك
                </>
              ) : (
                <>
                  متابعة
                  <ArrowLeft className="size-4" />
                </>
              )}
            </button>
          </div>
        </main>
      )}
    </div>
  );
}

/* ── Apps step: which apps to block + two simple protections ──────── */

function AppsStep({
  apps,
  toggleApp,
  safeSearch,
  setSafeSearch,
  blockBypass,
  setBlockBypass,
}: {
  apps: string[];
  toggleApp: (id: string) => void;
  safeSearch: boolean;
  setSafeSearch: (v: boolean) => void;
  blockBypass: boolean;
  setBlockBypass: (v: boolean) => void;
}) {
  return (
    <div key="apps" className="animate-fade-up">
      <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
        حماية مخصّصة
      </span>
      <h1 className="mt-4 text-3xl font-extrabold leading-snug tracking-tight text-brand-800 sm:text-4xl">
        أي التطبيقات تريد حجبها؟
      </h1>
      <p className="mt-2 text-lg text-ink-500">
        اختر ما تريد منعه بالتحديد — سنجهّز لك ملف حماية مخصّصًا. يمكنك التخطّي إن
        اكتفيت بحجب الفئات العامة.
      </p>

      <div className="mt-8 flex flex-wrap gap-2.5">
        {APP_SERVICES.map((svc) => {
          const active = apps.includes(svc.id);
          return (
            <button
              key={svc.id}
              type="button"
              onClick={() => toggleApp(svc.id)}
              aria-pressed={active}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition-all",
                active
                  ? "border-teal-400 bg-teal-400 text-white shadow-soft"
                  : "border-border bg-white text-ink-600 hover:border-brand-200",
              )}
            >
              {active && <Check className="size-4" strokeWidth={3} />}
              {svc.label}
            </button>
          );
        })}
      </div>

      <div className="mt-9 space-y-3">
        <ToggleRow
          title="فرض البحث الآمن"
          subtitle="يخفي النتائج غير اللائقة من جوجل وبينج ويوتيوب تلقائيًا."
          icon="ShieldCheck"
          checked={safeSearch}
          onChange={() => setSafeSearch(!safeSearch)}
        />
        <ToggleRow
          title="منع وسائل التحايل"
          subtitle="يمنع تطبيقات VPN والبروكسي المستخدمة للالتفاف على الحجب."
          icon="Lock"
          checked={blockBypass}
          onChange={() => setBlockBypass(!blockBypass)}
        />
      </div>
    </div>
  );
}

function ToggleRow({
  title,
  subtitle,
  icon,
  checked,
  onChange,
}: {
  title: string;
  subtitle: string;
  icon: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={checked}
      className={cn(
        "flex w-full items-center gap-4 rounded-2xl border-2 bg-white p-4 text-right transition-all",
        checked ? "border-teal-400 shadow-glow" : "border-border shadow-soft hover:border-brand-200",
      )}
    >
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors",
          checked ? "bg-teal-400 text-white" : "bg-brand-50 text-brand-500",
        )}
      >
        <Icon name={icon} className="size-5" />
      </span>
      <span className="flex-1">
        <span className="block font-bold text-brand-800">{title}</span>
        <span className="mt-0.5 block text-sm text-ink-500">{subtitle}</span>
      </span>
      <span
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "bg-teal-400" : "bg-ink-200",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
            checked ? "inset-s-0.5" : "inset-s-5.5",
          )}
        />
      </span>
    </button>
  );
}

function ComputingScreen({ provisioning }: { provisioning: boolean }) {
  const lines = provisioning
    ? [
        "نجهّز ملف حمايتك المخصّص…",
        "نضبط حجب التطبيقات التي اخترتها…",
        "نختار أفضل إعداد لكل جهاز…",
      ]
    : [
        "نحلل إجاباتك…",
        "نوازن بين الحماية والخصوصية والسرعة…",
        "نختار الحل الأمثل لك…",
      ];
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <div className="relative flex size-32 items-center justify-center">
        <div className="absolute size-32 rounded-full bg-mint-300/30 animate-pulse-ring" />
        <div
          className="absolute size-32 rounded-full bg-teal-400/20 animate-pulse-ring"
          style={{ animationDelay: "1s" }}
        />
        <div className="relative flex size-24 items-center justify-center rounded-3xl bg-white shadow-lift animate-float">
          <ShieldCheck className="size-12 text-teal-500" />
        </div>
      </div>
      <h2 className="mt-10 text-2xl font-extrabold text-brand-800">
        نجهّز توصيتك الآن
      </h2>
      <ul className="mt-4 space-y-1.5 text-ink-500">
        {lines.map((line, i) => (
          <li
            key={line}
            className="animate-fade-up"
            style={{ animationDelay: `${i * 250}ms` }}
          >
            {line}
          </li>
        ))}
      </ul>
    </main>
  );
}
