"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  Plus,
  Minus,
  Users,
  X,
  Globe,
  Lock,
  Ban,
} from "lucide-react";
import { QUESTIONS } from "@/lib/questionnaire";
import type {
  Answers,
  BlockCategory,
  Device,
  DeviceLanguage,
  RouterType,
  WindowsVersion,
} from "@/lib/types";
import {
  DEVICE_LANGUAGE_LABELS,
  NO_LANGUAGE_DEVICES,
  WINDOWS_VERSION_LABELS,
} from "@/lib/types";
import { ROUTER_PROFILE_LIST } from "@/lib/routers";
import { APP_SERVICES, needsNextDns } from "@/lib/nextdns";
import { presetForAudience } from "@/lib/protection-presets";
import { AUDIENCE_LABELS } from "@/lib/types";
import { encodeAnswers } from "@/lib/answers";
import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";
import type { Question } from "@/lib/questionnaire";

type Draft = Record<string, string | string[]>;

/** The one block category that is always on and can't be turned off. */
const LOCKED_BLOCK = "pornography";

/**
 * A step in the flow: a static question, the apps step, the device-details step
 * (interface language + Windows version + router type), or the beneficiaries step.
 */
type Phase =
  | { kind: "question"; question: Question }
  | { kind: "apps" }
  | { kind: "details" }
  | { kind: "beneficiaries" };

export function Questionnaire({ signedIn = false }: { signedIn?: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({});
  // NextDNS customization — which apps to block, plus two simple protections.
  const [apps, setApps] = useState<string[]>([]);
  const [safeSearch, setSafeSearch] = useState(true);
  const [blockBypass, setBlockBypass] = useState(true);
  // Custom denylist — specific websites the person types in to always block.
  const [denylist, setDenylist] = useState<string[]>([]);
  // Interface language per device, the Windows version, and the router's ISP —
  // captured in the device-details step so guides match what the user sees.
  const [langs, setLangs] = useState<Partial<Record<Device, DeviceLanguage>>>({});
  const [winVersion, setWinVersion] = useState<WindowsVersion>("win11");
  const [routerType, setRouterType] = useState<RouterType>("we");
  // How many people this protection will benefit (impact/usage analytics).
  // null = "use the derived default"; a number = the user's explicit choice.
  const [beneficiaryCountRaw, setBeneficiaryCount] = useState<number | null>(null);
  const [computing, setComputing] = useState(false);

  // Smoothly return to the top on every step change — so each new question
  // (next, back, or auto-advance) starts from the top, not mid-scroll.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const blockSel = (Array.isArray(draft.block) ? draft.block : []) as BlockCategory[];
  const selectedDevices = (
    Array.isArray(draft.devices) ? draft.devices : []
  ) as Device[];
  // Only Android / iPhone are asked a language — Windows and Mac always use the
  // English guide, and the router has no interface language.
  const langDevices = selectedDevices.filter(
    (d) => !NO_LANGUAGE_DEVICES.includes(d),
  );
  const hasWindows = selectedDevices.includes("windows");
  const hasRouter = selectedDevices.includes("router");
  const audience = draft.audience as Answers["audience"] | undefined;

  // A whole-home router protects everyone in the house, so its default is a
  // household-sized 3 people; a per-device setup defaults to a single person.
  // The user's own choice (once made) always wins over this derived default.
  const beneficiaryCount = beneficiaryCountRaw ?? (hasRouter ? 3 : 1);

  // Whether the block choices call for a personal NextDNS profile (app blocking).
  const showApps = needsNextDns(blockSel);
  // The details step appears when there's anything device-specific to tailor.
  const hasDetailStep = langDevices.length > 0 || hasWindows || hasRouter;
  // Ask how many benefit — except when a person protects only themselves on
  // their own devices (audience "self" and no whole-home router), where it's one.
  const showBeneficiaries = !(audience === "self" && !hasRouter);

  // Build the ordered flow. The apps step slots in right after "ما الذي تريد
  // حجبه؟"; the details + beneficiaries steps are appended once devices are known.
  const phases = useMemo<Phase[]>(() => {
    const list: Phase[] = [];
    for (const q of QUESTIONS) {
      list.push({ kind: "question", question: q });
      if (q.id === "block" && showApps) list.push({ kind: "apps" });
    }
    if (hasDetailStep) list.push({ kind: "details" });
    if (showBeneficiaries) list.push({ kind: "beneficiaries" });
    return list;
  }, [showApps, hasDetailStep, showBeneficiaries]);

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

  function addDomain(raw: string) {
    const domain = raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/^\*\./, "");
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return;
    setDenylist((prev) => (prev.includes(domain) ? prev : [...prev, domain]));
  }

  function removeDomain(domain: string) {
    setDenylist((prev) => prev.filter((d) => d !== domain));
  }

  function select(value: string) {
    if (!question) return;
    if (question.type === "single") {
      setDraft((d) => {
        const next = { ...d, [question.id]: value };
        // Pre-fill the protection choices from the age/audience preset, so a
        // non-technical parent never faces the category step blank. Fully
        // editable on the next step; re-applied if they change the audience.
        if (question.id === "audience") {
          const preset = presetForAudience(value as Answers["audience"]);
          next.block = preset.block;
          setApps(preset.apps);
          setSafeSearch(preset.safeSearch);
          setBlockBypass(preset.blockBypass);
        }
        return next;
      });
      // Gentle auto-advance for single-select — feels effortless.
      window.setTimeout(() => setStep((s) => (s < totalSteps - 1 ? s + 1 : s)), 260);
    } else {
      setDraft((d) => {
        const existing = Array.isArray(d[question.id])
          ? (d[question.id] as string[])
          : [];
        // Pornography is mandatory — it can never be turned off on the block step.
        if (question.id === "block" && value === LOCKED_BLOCK) return d;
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
      // Priority and tech-comfort are no longer asked (they didn't change the
      // outcome); keep sensible defaults so the recommendation stays balanced.
      priority: "balance",
      tech: "beginner",
      devices: selectedDevices,
      ...(langDevices.length > 0 ? { deviceLanguages } : {}),
      ...(hasWindows ? { windowsVersion: winVersion } : {}),
      ...(hasRouter ? { routerType } : {}),
      ...(showBeneficiaries ? { beneficiaryCount } : {}),
      ...(showApps
        ? {
            apps,
            safeSearch,
            blockBypass,
            ...(denylist.length > 0 ? { denylist } : {}),
          }
        : {}),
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
          <div className="flex items-center gap-3">
            <Logo />
            {signedIn && (
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center px-2 text-sm font-bold text-ink-700 underline underline-offset-4"
              >
                حماياتي
              </Link>
            )}
          </div>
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
        <ComputingScreen
          provisioning={
            showApps && selectedDevices.some((d) => d !== "router")
          }
        />
      ) : (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-14">
          {phase?.kind === "apps" ? (
            <AppsStep
              apps={apps}
              toggleApp={toggleApp}
              safeSearch={safeSearch}
              setSafeSearch={setSafeSearch}
              blockBypass={blockBypass}
              setBlockBypass={setBlockBypass}
              denylist={denylist}
              addDomain={addDomain}
              removeDomain={removeDomain}
            />
          ) : phase?.kind === "details" ? (
            <div key="device-details" className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
                تفاصيل الإعداد
              </span>
              <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight text-brand-800 sm:mt-4 sm:text-4xl">
                لنخصّص دليلك خطوة بخطوة
              </h1>
              <p className="mt-2 text-base text-ink-500 sm:text-lg">
                تفاصيل بسيطة عن أجهزتك حتى نعرض لك خطوات الإعداد الصحيحة تمامًا.
              </p>

              {langDevices.length > 0 && (
              <div className="mt-6 sm:mt-8">
                <h2 className="text-lg font-extrabold text-brand-800">
                  بأي لغة تظهر أجهزتك؟
                </h2>
                <p className="mt-1 text-ink-500">
                  سنعرض أسماء الأزرار كما تراها تمامًا على كل جهاز.
                </p>
                <div className="mt-4 space-y-3.5">
                {langDevices.map((device) => {
                  const meta = deviceMeta[device];
                  return (
                    <div
                      key={device}
                      className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-border bg-white p-3.5 shadow-soft sm:gap-4 sm:p-4"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 sm:size-12">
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
              </div>
              )}

              {hasWindows && (
                <div className="mt-7 sm:mt-9">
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
                            "group flex items-center gap-3 rounded-2xl border-2 bg-white p-3.5 text-right transition-all duration-200 sm:gap-4 sm:p-4",
                            active
                              ? "border-teal-400 shadow-glow"
                              : "border-border shadow-soft hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors sm:size-12",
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

              {hasRouter && (
                <div className="mt-7 sm:mt-9">
                  <h2 className="text-lg font-extrabold text-brand-800">
                    ما نوع راوتر الإنترنت لديك؟
                  </h2>
                  <p className="mt-1 text-ink-500">
                    تختلف خطوات الإعداد بين الشركات — اختر مزوّدك لنعرض لك الطريقة
                    الصحيحة لراوترك.
                  </p>
                  <div className="mt-4 grid gap-3.5 sm:grid-cols-3">
                    {ROUTER_PROFILE_LIST.map((profile) => {
                      const active = routerType === profile.type;
                      return (
                        <button
                          key={profile.type}
                          type="button"
                          onClick={() => setRouterType(profile.type)}
                          aria-pressed={active}
                          className={cn(
                            "group flex items-center gap-3 rounded-2xl border-2 bg-white p-3.5 text-right transition-all duration-200 sm:p-4",
                            active
                              ? "border-teal-400 shadow-glow"
                              : "border-border shadow-soft hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card",
                          )}
                        >
                          <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-50">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={profile.img}
                              alt=""
                              aria-hidden
                              width={24}
                              height={24}
                              loading="lazy"
                              className="size-6 object-contain"
                            />
                          </span>
                          <span className="flex-1 font-bold text-brand-800">
                            {profile.label}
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

                  <div className="mt-4 flex items-start gap-3 rounded-2xl bg-mint-50 p-4 text-right">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-mint-100 text-mint-700">
                      <ShieldCheck className="size-5" />
                    </span>
                    <p className="text-sm leading-6 text-ink-600">
                      <span className="font-bold text-brand-800">
                        حماية الراوتر تغطّي المنزل كله ومن فيه
                      </span>{" "}
                      — كل هاتف وتلفاز وجهاز يتصل بالإنترنت، حتى أجهزة الضيوف
                      والأطفال. إنها طبقة أمان إضافية مهمة لحماية العائلة. لا تشمل
                      الخيارات المتقدمة المخصّصة (مثل حجب تطبيق بعينه) — تلك تبقى
                      على أجهزتك الشخصية، لذا الأفضل تفعيل الاثنين معًا.
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : phase?.kind === "beneficiaries" ? (
            <BeneficiariesStep
              count={beneficiaryCount}
              setCount={setBeneficiaryCount}
            />
          ) : (
            question && (
              <div key={question.id} className="animate-fade-up">
                <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
                  {question.eyebrow}
                </span>
                <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight text-brand-800 sm:mt-4 sm:text-4xl">
                  {question.title}
                </h1>
                <p className="mt-2 text-base text-ink-500 sm:text-lg">{question.subtitle}</p>

                {/* On the block step, tell the parent we've pre-selected a safe
                    starting point for their chosen audience — they just adjust. */}
                {question.id === "block" && audience && (
                  <div className="mt-5 flex items-start gap-3 rounded-2xl border border-mint-200 bg-mint-50/70 p-4">
                    <ShieldCheck className="mt-0.5 size-5 shrink-0 text-mint-600" />
                    <p className="text-sm font-bold leading-6 text-mint-800">
                      اخترنا لك حماية مناسبة لـ«{AUDIENCE_LABELS[audience]}» — هذه
                      توصيتنا، وأنت حرّ في تعديلها كما تريد.
                    </p>
                  </div>
                )}

                <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-3.5">
                  {question.options.map((option, i) => {
                    // Pornography on the block step is mandatory: always shown as
                    // selected, with a lock instead of a checkbox, and un-tappable.
                    const locked =
                      question.id === "block" && option.value === LOCKED_BLOCK;
                    const isSelected =
                      locked || selectedValues.includes(option.value);
                    // A divider before the first "separated" option splits the
                    // list into a second group (e.g. "أو جهّز الحماية لغيرك").
                    const startsGroup =
                      option.separated && !question.options[i - 1]?.separated;
                    return (
                      <Fragment key={option.value}>
                        {startsGroup && (
                          <div className="flex items-center gap-3 pt-2 sm:col-span-2">
                            <span className="h-px flex-1 bg-border" />
                            <span className="text-xs font-bold text-ink-400">
                              أو جهّز الحماية لغيرك
                            </span>
                            <span className="h-px flex-1 bg-border" />
                          </div>
                        )}
                      <button
                        type="button"
                        onClick={locked ? undefined : () => select(option.value)}
                        aria-pressed={isSelected}
                        aria-disabled={locked || undefined}
                        className={cn(
                          "group flex items-center gap-3 rounded-2xl border-2 bg-white p-3.5 text-right transition-all duration-200 sm:gap-4 sm:p-4",
                          isSelected
                            ? "border-teal-400 shadow-glow"
                            : "border-border shadow-soft hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card",
                          locked && "cursor-default",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors sm:size-12",
                            isSelected
                              ? "bg-teal-400 text-white"
                              : "bg-brand-50 text-brand-500 group-hover:bg-brand-100",
                          )}
                        >
                          <Icon name={option.icon} className="size-6" />
                        </span>
                        <span className="flex-1">
                          <span className="flex flex-wrap items-center gap-2 font-bold text-brand-800">
                            {option.label}
                            {locked && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-extrabold text-teal-600">
                                <Lock className="size-3" strokeWidth={3} />
                                دائمًا مفعّل
                              </span>
                            )}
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
                          {locked ? (
                            <Lock className="size-3.5" strokeWidth={3} />
                          ) : (
                            <Check className="size-4" strokeWidth={3} />
                          )}
                        </span>
                      </button>
                      </Fragment>
                    );
                  })}
                </div>
              </div>
            )
          )}

          {/* Controls */}
          <div className="mt-auto flex items-center justify-between pt-8 sm:pt-10">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0}
              className="cursour-pointer inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-ink-500 transition-colors hover:bg-white/70 hover:text-brand-600 disabled:pointer-events-none disabled:opacity-0"
            >
              <ArrowRight className="size-4" />
              الخطوة السابقة
            </button>

            {step === totalSteps - 1 ? (
              // The finish line — a bigger, brand-gradient CTA with a soft glow, a
              // hover shine sweep and a twinkling sparkle, so the last tap feels
              // like a reward rather than just another "التالي".
              <button
                type="button"
                onClick={goNext}
                disabled={!canProceed}
                className="cursor-pointer group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(120deg,var(--color-brand-500),var(--color-teal-400)_55%,var(--color-mint-400))] bg-size-[200%_auto] px-7 py-3 text-[15px] font-extrabold text-white shadow-[0_12px_34px_-10px_rgba(76,160,168,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-right hover:shadow-[0_18px_42px_-10px_rgba(76,160,168,0.95)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none"
              >
                {/* Shine sweep on hover */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
                <ShieldCheck className="relative size-4 shrink-0" />
                <span className="relative">ابدأ الحماية</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={goNext}
                disabled={!canProceed}
                className="cursor-pointer group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(120deg,var(--color-brand-500),var(--color-teal-400)_55%,var(--color-mint-400))] bg-size-[200%_auto] px-7 py-3 text-[15px] font-extrabold text-white shadow-[0_12px_34px_-10px_rgba(76,160,168,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-right hover:shadow-[0_18px_42px_-10px_rgba(76,160,168,0.95)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none"
              >
                {/* Shine sweep on hover */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
                <span className="relative">التالي</span>
                <ArrowLeft className="relative size-4 shrink-0" />
              </button>
            )}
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
  denylist,
  addDomain,
  removeDomain,
}: {
  apps: string[];
  toggleApp: (id: string) => void;
  safeSearch: boolean;
  setSafeSearch: (v: boolean) => void;
  blockBypass: boolean;
  setBlockBypass: (v: boolean) => void;
  denylist: string[];
  addDomain: (raw: string) => void;
  removeDomain: (domain: string) => void;
}) {
  const [domainInput, setDomainInput] = useState("");

  function submitDomain() {
    addDomain(domainInput);
    setDomainInput("");
  }
  const [showAllApps, setShowAllApps] = useState(false);
  // Apps common in Egypt first; the rest sit behind a "show more" toggle. Any
  // app already selected stays visible so a choice never disappears.
  const { visibleApps, hiddenAppCount } = useMemo(() => {
    const shown = APP_SERVICES.filter(
      (a) => showAllApps || a.popular || apps.includes(a.id),
    );
    return { visibleApps: shown, hiddenAppCount: APP_SERVICES.length - shown.length };
  }, [showAllApps, apps]);

  return (
    <div key="apps" className="animate-fade-up">
      <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
        حماية مخصّصة
      </span>
      <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight text-brand-800 sm:mt-4 sm:text-4xl">
        أي التطبيقات تريد حجبها؟
      </h1>
      <p className="mt-2 text-base text-ink-500 sm:text-lg">
        اختر ما تريد منعه بالتحديد — سنجهّز لك ملف حماية مخصّصًا. يمكنك التخطّي إن
        اكتفيت بحجب الفئات العامة.
      </p>

      <div className="mt-6 flex flex-wrap gap-2.5 sm:mt-8">
        {visibleApps.map((svc) => {
          const active = apps.includes(svc.id);
          return (
            <button
              key={svc.id}
              type="button"
              onClick={() => toggleApp(svc.id)}
              aria-pressed={active}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition-all",
                // A blocked app reads as blocked: red with a "banned" mark and a
                // struck-through name, so the choice is unmistakable at a glance.
                active
                  ? "border-red-500 bg-red-500 text-white shadow-soft"
                  : "border-border bg-white text-ink-600 hover:border-brand-200",
              )}
            >
              {active ? (
                <Ban className="size-4" strokeWidth={2.5} />
              ) : (
                <img
                  src={svc.img}
                  alt=""
                  aria-hidden
                  width={18}
                  height={18}
                  loading="lazy"
                  className="size-4.5 shrink-0 rounded-sm bg-white object-contain"
                />
              )}
              <span className={cn(active && "line-through decoration-white/70")}>
                {svc.label}
              </span>
            </button>
          );
        })}
      </div>

      {(hiddenAppCount > 0 || showAllApps) && (
        <button
          type="button"
          onClick={() => setShowAllApps((v) => !v)}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-white px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:border-brand-200"
        >
          <ChevronDown
            className={cn("size-4 transition-transform", showAllApps && "rotate-180")}
          />
          {showAllApps ? "عرض أقل" : `عرض المزيد من التطبيقات (${hiddenAppCount}+)`}
        </button>
      )}

      {/* Custom blocklist — block specific websites by name. */}
      <div className="mt-7 rounded-3xl border border-border bg-white p-5 shadow-soft sm:mt-9 sm:p-6">
        <div className="flex items-center gap-2">
          <Globe className="size-5 text-teal-500" />
          <h2 className="text-lg font-extrabold text-brand-800">
            حجب مواقع محددة (اختياري)
          </h2>
        </div>
        <p className="mt-2 text-sm text-ink-500">
          يتم حجبه حتي لو كان من ضمن المواقع الغير محجوبة في الحماية
          <br></br>
          أضف أي موقع تريد حجبه بالاسم (اختياري). اكتب اسم الموقع فقط، مثل:
          example.com
        </p>

        <div className="mt-4 flex gap-2">
          <input
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submitDomain();
              }
            }}
            dir="ltr"
            placeholder="example.com"
            className="w-full rounded-xl border-2 border-border bg-surface-muted px-4 py-2.5 text-brand-800 outline-none transition-colors placeholder:text-ink-300 focus:border-teal-400 focus:bg-white"
          />
          <button
            type="button"
            onClick={submitDomain}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-600"
          >
            <Plus className="size-4" />
            إضافة
          </button>
        </div>

        {denylist.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {denylist.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1.5 font-latin text-sm font-semibold text-brand-700"
              >
                {d}
                <button
                  type="button"
                  onClick={() => removeDomain(d)}
                  aria-label={`إزالة ${d}`}
                  className="text-ink-400 transition-colors hover:text-red-500"
                >
                  <X className="size-3.5" strokeWidth={3} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 space-y-3">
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
        "flex w-full items-center gap-3 rounded-2xl border-2 bg-white p-3.5 text-right transition-all sm:gap-4 sm:p-4",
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

/* ── Beneficiaries: how many people this protection will help ──────── */

function BeneficiariesStep({
  count,
  setCount,
}: {
  count: number;
  setCount: (n: number) => void;
}) {
  const clamp = (n: number) => Math.max(1, Math.min(999, n));
  const presets = [1, 2, 3, 5, 8];

  return (
    <div key="beneficiaries" className="animate-fade-up">
      <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
        أثر الحماية
      </span>
      <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight text-brand-800 sm:mt-4 sm:text-4xl">
        كم شخصًا تريد تفعيل هذه الحماية عنده؟
      </h1>
      <p className="mt-2 text-base text-ink-500 sm:text-lg">
        عدد تقريبي لمن سيستفيد من هذا الإعداد, يساعدنا على معرفة أثر المشروع في
        حماية الناس.
      </p>

      <div className="mt-6 flex items-center justify-center gap-4 rounded-3xl border border-border bg-white p-5 shadow-soft sm:mt-8 sm:gap-5 sm:p-6">
        <button
          type="button"
          onClick={() => setCount(clamp(count - 1))}
          aria-label="إنقاص العدد"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-border text-brand-600 transition-colors hover:border-brand-300 hover:bg-brand-50 active:scale-95 sm:size-12"
        >
          <Minus className="size-5" strokeWidth={3} />
        </button>
        <div className="flex min-w-28 flex-col items-center">
          <span className="flex items-center gap-2 font-latin text-4xl font-extrabold text-brand-800 sm:text-5xl">
            <Users className="size-7 text-teal-500 sm:size-8" />
            {count}
          </span>
          <span className="mt-1 text-sm text-ink-400">
            {count === 1 ? "شخص واحد" : "أشخاص"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCount(clamp(count + 1))}
          aria-label="زيادة العدد"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-border text-brand-600 transition-colors hover:border-brand-300 hover:bg-brand-50 active:scale-95 sm:size-12"
        >
          <Plus className="size-5" strokeWidth={3} />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2.5">
        {presets.map((n) => {
          const active = count === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => setCount(n)}
              aria-pressed={active}
              className={cn(
                "min-w-14 rounded-full border-2 px-4 py-2 font-latin text-sm font-bold transition-all",
                active
                  ? "border-teal-400 bg-teal-400 text-white shadow-soft"
                  : "border-border bg-white text-ink-600 hover:border-brand-200",
              )}
            >
              {n === 8 ? "+8" : n}
            </button>
          );
        })}
      </div>
    </div>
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
      <ul className="mt-10 space-y-1.5 text-ink-500">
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
