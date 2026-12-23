"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { btn, num } from "@/components/app-ui/kit";
import { counted, PEOPLE } from "@/components/admin/words";
import { ShieldFace } from "@/components/dashboard/shield-face";
import { ChoiceCard, GroupTitle, Step, SwitchList, SwitchRow } from "@/components/questionnaire/parts";
import { PlanPanel, type PlanLine } from "@/components/questionnaire/plan-panel";
import { AppsStep, DetailsStep, PeopleStep } from "@/components/questionnaire/steps";
import { Logo } from "@/components/ui/logo";
import { encodeAnswers } from "@/lib/answers";
import { needsNextDns } from "@/lib/nextdns";
import { presetForAudience } from "@/lib/protection-presets";
import { QUESTIONS } from "@/lib/questionnaire";
import {
  AUDIENCE_LABELS,
  NO_LANGUAGE_DEVICES,
  type Answers,
  type Audience,
  type BlockCategory,
  type Device,
  type DeviceLanguage,
  type RouterType,
  type WindowsVersion,
} from "@/lib/types";
import { cn } from "@/lib/utils";

/** The one block category that is always on and can't be turned off. */
const LOCKED_BLOCK: BlockCategory = "pornography";

/** The first answer moves on by itself, after a beat to see it land. */
const ADVANCE_MS = 260;

type Phase = "audience" | "block" | "apps" | "devices" | "details" | "people";

const PLAN_LABEL: Record<Phase, string> = {
  audience: "من نحمي",
  block: "ما نحجبه",
  apps: "التطبيقات",
  devices: "الأجهزة",
  details: "تفاصيل التركيب",
  people: "عدد من نحميهم",
};

const KINDS = { one: "نوع واحد", two: "نوعان", few: "أنواع", many: "نوعًا" };
const APPS = { one: "تطبيق واحد", two: "تطبيقين", few: "تطبيقات", many: "تطبيقًا" };

const question = (id: "audience" | "block" | "devices") => QUESTIONS.find((q) => q.id === id)!;
const DEVICE_META = Object.fromEntries(question("devices").options.map((o) => [o.value, { label: o.label, icon: o.icon }]));

const toggled = <T,>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function Questionnaire({ signedIn = false }: { signedIn?: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [moved, setMoved] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const [audience, setAudience] = useState<Audience | null>(null);
  const [block, setBlock] = useState<BlockCategory[]>([]);
  const [apps, setApps] = useState<string[]>([]);
  const [safeSearch, setSafeSearch] = useState(true);
  const [blockBypass, setBlockBypass] = useState(true);
  const [denylist, setDenylist] = useState<string[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  // Interface language per device, Windows version and router company, so the
  // guides match what the person sees.
  const [langs, setLangs] = useState<Partial<Record<Device, DeviceLanguage>>>({});
  const [windows, setWindows] = useState<WindowsVersion>("win11");
  const [routerType, setRouterType] = useState<RouterType>("we");
  // Null until they choose, so the default can follow their other answers.
  const [chosenCount, setCount] = useState<number | null>(null);

  // Windows and Mac always use the English guide, and a router has no language.
  const langDevices = devices.filter((d) => !NO_LANGUAGE_DEVICES.includes(d));
  const hasWindows = devices.includes("windows");
  const hasRouter = devices.includes("router");
  const langOf = (d: Device): DeviceLanguage => langs[d] ?? "ar";
  // A router covers a household; a single device usually covers one person.
  const count = chosenCount ?? (hasRouter ? 3 : 1);

  const showApps = needsNextDns(block);
  const showDetails = langDevices.length > 0 || hasWindows || hasRouter;
  // One person protecting their own devices is always one.
  const showPeople = !(audience === "self" && !hasRouter);

  const phases = useMemo<Phase[]>(
    () => [
      "audience",
      "block",
      ...(showApps ? (["apps"] as const) : []),
      "devices",
      ...(showDetails ? (["details"] as const) : []),
      ...(showPeople ? (["people"] as const) : []),
    ],
    [showApps, showDetails, showPeople],
  );
  const phase = phases[Math.min(step, phases.length - 1)];
  const last = step >= phases.length - 1;
  const canProceed = phase === "audience" ? audience !== null : phase === "devices" ? devices.length > 0 : true;

  // Every question starts from its top.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  function go(to: number) {
    setMoved(true);
    setStep(to);
  }

  function chooseAudience(value: Audience) {
    // The recommendation, so nobody faces an empty list. Choosing the same person
    // again keeps whatever they changed since.
    if (value !== audience) {
      const preset = presetForAudience(value);
      setAudience(value);
      setBlock(preset.block);
      setApps(preset.apps);
      setSafeSearch(preset.safeSearch);
      setBlockBypass(preset.blockBypass);
    }
    window.setTimeout(() => {
      setMoved(true);
      // Only from the first question: a second tap must not skip the next one.
      setStep((s) => (s === 0 ? 1 : s));
    }, ADVANCE_MS);
  }

  function finish() {
    if (finishing || !audience) return;
    setFinishing(true);
    const answers: Answers = {
      audience,
      block,
      // No longer asked: they never changed the outcome.
      priority: "balance",
      tech: "beginner",
      devices,
      ...(langDevices.length > 0 ? { deviceLanguages: Object.fromEntries(langDevices.map((d) => [d, langOf(d)])) } : {}),
      ...(hasWindows ? { windowsVersion: windows } : {}),
      ...(hasRouter ? { routerType } : {}),
      ...(showPeople ? { beneficiaryCount: count } : {}),
      ...(showApps ? { apps, safeSearch, blockBypass, ...(denylist.length > 0 ? { denylist } : {}) } : {}),
    };
    // The account is created with these answers; signed-in people are forwarded on.
    router.push(`/register?a=${encodeAnswers(answers)}`);
  }

  const summary: Record<Phase, string | undefined> = {
    audience: audience ? AUDIENCE_LABELS[audience] : undefined,
    block: counted(block.length, KINDS),
    apps: apps.length > 0 ? `حجب ${counted(apps.length, APPS)}` : "بدون حجب تطبيقات",
    devices: devices.map((d) => DEVICE_META[d]?.label ?? d).join("، "),
    details: "جاهزة",
    people: counted(count, PEOPLE),
  };
  const lines: PlanLine[] = phases.map((p, i) => ({
    label: PLAN_LABEL[p],
    state: i < step ? "done" : i === step ? "now" : "next",
    ...(i < step ? { value: summary[p], onEdit: () => go(i) } : {}),
  }));

  if (finishing) return <Finishing />;

  return (
    <div className="min-h-dvh bg-surface-muted lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] xl:grid-cols-[26rem_minmax(0,1fr)]">
      <PlanPanel lines={lines} signedIn={signedIn} />

      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-20 bg-surface-muted">
          <div className="mx-auto max-w-2xl px-4 pb-3 pt-3 sm:px-6 lg:pt-8">
            <div className="flex min-h-11 items-center justify-between gap-4 lg:min-h-0">
              <span className="lg:hidden">
                <Logo />
              </span>
              <p className="text-sm font-bold text-ink-600">
                {/* The number of steps depends on the first answer, so it isn't promised before. */}
                {audience ? `${num(step + 1)} من ${num(phases.length)}` : "أقل من ٣ دقائق"}
              </p>
              {signedIn && (
                <Link href="/dashboard" className="inline-flex min-h-11 items-center text-sm font-bold text-brand-600 hover:underline">
                  حماياتي
                </Link>
              )}
            </div>
            <div aria-hidden className="mt-1 flex gap-1.5 lg:mt-3">
              {phases.map((p, i) => (
                <span key={p} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-200">
                  <span
                    className={cn(
                      "block h-full origin-right rounded-full bg-teal-600 transition-transform duration-300",
                      i <= step ? "scale-x-100" : "scale-x-0",
                    )}
                  />
                </span>
              ))}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-10 pt-6 sm:px-6 sm:pt-10">
          {phase === "audience" && (
            <Step key="audience" focus={moved} {...text("audience")}>
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                {question("audience").options.map((o) => (
                  <ChoiceCard key={o.value} {...o} active={audience === o.value} onClick={() => chooseAudience(o.value as Audience)} />
                ))}
              </div>
            </Step>
          )}

          {phase === "block" && audience && (
            <Step key="block" focus {...text("block")}>
              <BlockGroups audience={audience} block={block} onToggle={(v) => setBlock((b) => toggled(b, v))} />
            </Step>
          )}

          {phase === "apps" && (
            <Step key="apps" focus title="هل تريد حجب تطبيقات؟" subtitle="اضغط على التطبيق لحجبه. ولو لا تريد، انتقل للخطوة التالية.">
              <AppsStep
                block={block}
                apps={apps}
                onApp={(id) => setApps((a) => toggled(a, id))}
                denylist={denylist}
                onDenylist={setDenylist}
                safeSearch={safeSearch}
                onSafeSearch={() => setSafeSearch(!safeSearch)}
                blockBypass={blockBypass}
                onBlockBypass={() => setBlockBypass(!blockBypass)}
              />
            </Step>
          )}

          {phase === "devices" && (
            <Step key="devices" focus {...text("devices")}>
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                {question("devices").options.map((o) => (
                  <ChoiceCard
                    key={o.value}
                    {...o}
                    multi
                    active={devices.includes(o.value as Device)}
                    onClick={() => setDevices((d) => toggled(d, o.value as Device))}
                  />
                ))}
              </div>
            </Step>
          )}

          {phase === "details" && (
            <Step key="details" focus title="تفصيلة صغيرة عن أجهزتك" subtitle="لنعرض لك خطوات التركيب كما ستراها أمامك.">
              <DetailsStep
                langDevices={langDevices}
                deviceMeta={DEVICE_META}
                langOf={langOf}
                onLang={(d, l) => setLangs((prev) => ({ ...prev, [d]: l }))}
                windows={hasWindows ? windows : null}
                onWindows={setWindows}
                router={hasRouter ? routerType : null}
                onRouter={setRouterType}
              />
            </Step>
          )}

          {phase === "people" && (
            <Step key="people" focus title="كم شخصًا ستحمي؟" subtitle="رقم تقريبي يكفي. يساعدنا أن نعرف أثر وقاية.">
              <PeopleStep count={count} onCount={setCount} />
            </Step>
          )}
        </main>

        {/* Nothing to press until the first answer, which moves on by itself. */}
        {(step > 0 || audience) && (
          <footer className="sticky bottom-0 z-20 border-t border-border bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
            <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3 sm:px-6">
              {step > 0 && (
                <button type="button" onClick={() => go(step - 1)} className={btn("outline", "min-h-13 px-4")}>
                  <ArrowRight className="size-5" />
                  <span className="max-xs:sr-only">السابق</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => (last ? finish() : go(step + 1))}
                disabled={!canProceed}
                className={btn("primary", "min-h-13 flex-1 text-base sm:ms-auto sm:flex-none sm:px-12")}
              >
                {last ? (
                  <>
                    <ShieldCheck className="size-5" />
                    احفظ حمايتي
                  </>
                ) : (
                  <>
                    {phase === "devices" && !canProceed ? "اختر جهازًا أولًا" : phase === "apps" && apps.length + denylist.length === 0 ? "تخطَّ" : "التالي"}
                    <ArrowLeft className="size-5" />
                  </>
                )}
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}

const text = (id: "audience" | "block" | "devices") => ({ title: question(id).title, subtitle: question(id).subtitle });

/** What we recommend for this person first, then what they may add. Rows never change places. */
function BlockGroups({ audience, block, onToggle }: { audience: Audience; block: BlockCategory[]; onToggle: (v: BlockCategory) => void }) {
  const recommended = presetForAudience(audience).block;
  const options = question("block").options;
  const row = (o: (typeof options)[number]) => {
    const value = o.value as BlockCategory;
    const locked = value === LOCKED_BLOCK;
    return (
      <SwitchRow
        key={value}
        icon={o.icon}
        title={o.label}
        description={o.description}
        locked={locked}
        checked={locked || block.includes(value)}
        onChange={() => onToggle(value)}
      />
    );
  };
  const extra = options.filter((o) => !recommended.includes(o.value as BlockCategory));
  return (
    <div className="space-y-9">
      <section>
        <GroupTitle>اخترناها لك</GroupTitle>
        <SwitchList>{options.filter((o) => recommended.includes(o.value as BlockCategory)).map(row)}</SwitchList>
      </section>
      {extra.length > 0 && (
        <section>
          <GroupTitle>أضفها إن أردت</GroupTitle>
          <SwitchList>{extra.map(row)}</SwitchList>
        </section>
      )}
    </div>
  );
}

function Finishing() {
  return (
    <main role="status" className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-brand-900 px-6 text-center text-white">
      <div className="bg-stars pointer-events-none absolute inset-0 opacity-70" />
      <ShieldFace mood="happy" className="relative h-auto w-28 animate-float" />
      <p className="relative mt-8 text-2xl font-extrabold">نحفظ اختياراتك</p>
      <p className="relative mt-2 text-brand-200">خطوة واحدة وتبدأ حمايتك.</p>
    </main>
  );
}
