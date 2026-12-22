"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Check,
  Loader2,
  Plus,
  X,
  ShieldCheck,
  ChevronDown,
  Sparkles,
  Lock,
} from "lucide-react";
import { APP_SERVICES } from "@/lib/nextdns";
import {
  PARENTAL_CATEGORIES,
  SECURITY_OPTIONS,
  PRIVACY_BLOCKLISTS,
  PRIVACY_NATIVES,
  enforceLockedSettings,
  isLockedCategory,
  isLockedSecurity,
  isLockedControl,
  type EditableSettings,
} from "@/lib/nextdns-settings";
import {
  blockKeys,
  formatWait,
  withoutBlock,
  type BlockKey,
  type BlockStep,
  type BlockWait,
} from "@/lib/block-wait";
import { BlockOffDialog } from "@/components/dashboard/block-off-dialog";
import { changeBlock, saveNextDnsSettings } from "@/app/dashboard/profiles/[id]/actions";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type ArrayField = "categories" | "services" | "blocklists" | "natives";
type BoolField =
  | "safeSearch"
  | "youtubeRestrictedMode"
  | "blockBypass"
  | "disguisedTrackers"
  | "allowAffiliate";
type DomainField = "denylist" | "allowlist";

const CONTROL_LABELS: Record<string, string> = {
  youtubeRestrictedMode: "وضع يوتيوب المقيّد",
};

function labelOf(block: BlockKey): string {
  const [kind, ...rest] = block.split(":");
  const id = rest.join(":");
  const from = { category: PARENTAL_CATEGORIES, app: APP_SERVICES, security: SECURITY_OPTIONS }[kind];
  return from?.find((o) => o.id === id)?.label ?? CONTROL_LABELS[id] ?? id;
}

export function ProfileSettings({
  nextDnsId,
  initial,
  waitingAllowlist = [],
  blocksLocked = false,
  initialWaits = [],
}: {
  nextDnsId: string;
  initial: EditableSettings;
  /** Allowlist entries still in their waiting period (not live yet). */
  waitingAllowlist?: string[];
  /** Switching a saved block off has to wait. */
  blocksLocked?: boolean;
  /** Requests already made to switch a block off. */
  initialWaits?: BlockWait[];
}) {
  // Seed with locked protections forced on, so the mandatory toggles show as
  // active immediately (and a first save persists them).
  const [s, setS] = useState<EditableSettings>(() =>
    enforceLockedSettings(initial),
  );
  // What the server has: a block in here can't just be switched off.
  const [saved, setSaved] = useState(s);
  const savedBlocks = useMemo(() => blockKeys(saved), [saved]);
  const [waits, setWaits] = useState(initialWaits);
  const [asking, setAsking] = useState<BlockKey | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [showAdvancedSecurity, setShowAdvancedSecurity] = useState(false);
  const [showAllApps, setShowAllApps] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  // Keep the essential protections up front; hide the deep technical ones
  // behind a reveal so a first-time, non-technical user isn't overwhelmed.
  const { basicSecurity, advancedSecurity } = useMemo(
    () => ({
      basicSecurity: SECURITY_OPTIONS.filter((o) => !o.advanced),
      advancedSecurity: SECURITY_OPTIONS.filter((o) => o.advanced),
    }),
    [],
  );

  // Apps common in Egypt first; the rest sit behind a "show more" toggle. Any
  // app already selected is always shown, so a hidden choice never disappears.
  const { visibleApps, hiddenAppCount } = useMemo(() => {
    const shown = APP_SERVICES.filter(
      (a) => showAllApps || a.popular || s.services.includes(a.id),
    );
    return {
      visibleApps: shown,
      hiddenAppCount: APP_SERVICES.length - shown.length,
    };
  }, [showAllApps, s.services]);

  /** True when switching this off opens the wait instead of editing. */
  function mustWait(block: BlockKey): boolean {
    if (!blocksLocked || !savedBlocks.has(block)) return false;
    setAskError(null);
    setAsking(block);
    return true;
  }

  /** What a control says while a request to switch it off is standing. */
  function waitNote(block: BlockKey): string | undefined {
    const wait = waits.find((w) => w.block === block);
    if (!wait) return undefined;
    return wait.leftMs > 0 ? `باقي ${formatWait(wait.leftMs)}` : "انتهت المدة، يمكنك إيقافه";
  }

  function answerAsk(step: BlockStep) {
    if (!asking) return;
    const block = asking;
    startTransition(async () => {
      const res = await changeBlock(nextDnsId, block, step).catch(
        () => ({ ok: false, reason: "failed" }) as const,
      );
      if (!res.ok) {
        setAskError(res.reason === "too-early" ? "لم تنتهِ المدة بعد." : "تعذّر تنفيذ الطلب، حاول مجددًا.");
        return;
      }
      setWaits(res.waits);
      setAsking(null);
      if (res.off) {
        setSaved((prev) => withoutBlock(prev, block));
        setS((prev) => withoutBlock(prev, block));
        toast(`تم إيقاف «${labelOf(block)}»`);
      }
    });
  }

  function toggleArray(field: ArrayField, id: string) {
    // Locked categories (e.g. porn) can never be removed.
    if (field === "categories" && isLockedCategory(id)) return;
    if (s[field].includes(id)) {
      if (field === "categories" && mustWait(`category:${id}`)) return;
      if (field === "services" && mustWait(`app:${id}`)) return;
    }
    setStatus("idle");
    setS((prev) => {
      const arr = prev[field];
      return {
        ...prev,
        [field]: arr.includes(id)
          ? arr.filter((x) => x !== id)
          : [...arr, id],
      };
    });
  }

  function setBool(field: BoolField, value: boolean) {
    // Locked controls (safe search, bypass) stay on.
    if (isLockedControl(field)) return;
    if (!value && mustWait(`control:${field}`)) return;
    setStatus("idle");
    setS((prev) => ({ ...prev, [field]: value }));
  }

  function toggleSecurity(id: string) {
    // Locked security protections (e.g. csam) can never be turned off.
    if (isLockedSecurity(id)) return;
    if (s.security[id] && mustWait(`security:${id}`)) return;
    setStatus("idle");
    setS((prev) => ({
      ...prev,
      security: { ...prev.security, [id]: !prev.security[id] },
    }));
  }

  function addDomain(field: DomainField, raw: string) {
    const domain = raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return;
    setStatus("idle");
    setS((prev) =>
      prev[field].includes(domain)
        ? prev
        : { ...prev, [field]: [...prev[field], domain] },
    );
  }

  function removeDomain(field: DomainField, domain: string) {
    if (field === "denylist" && mustWait(`site:${domain}`)) return;
    setStatus("idle");
    setS((prev) => ({
      ...prev,
      [field]: prev[field].filter((d) => d !== domain),
    }));
  }

  function save() {
    startTransition(async () => {
      try {
        const res = await saveNextDnsSettings(nextDnsId, s);
        setStatus(res.ok ? "saved" : "error");
        if (res.ok) {
          setSaved(res.settings ?? s);
          if (res.settings) {
            // The server put back blocks this page no longer had on.
            setS(res.settings);
            toast("تم الحفظ، وبقي ما كان محجوبًا كما هو");
          } else {
            toast("تم حفظ التغييرات — طُبّقت على أجهزتك فورًا");
          }
        } else {
          toast("تعذّر حفظ بعض الإعدادات، حاول مجددًا", "error");
        }
      } catch {
        setStatus("error");
        toast("تعذّر حفظ التغييرات، حاول مجددًا", "error");
      }
    });
  }

  return (
    <div className="space-y-6 pb-28">
      {/* Friendly, jargon-free orientation so anyone knows what this page does
          and that they can't break anything. */}
      {/* <div className="flex items-start gap-3 rounded-3xl border border-teal-200 bg-teal-50/60 p-5">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-500 shadow-soft">
          <Info className="size-5" />
        </span>
        <div className="text-sm leading-7 text-ink-600">
          <p className="font-extrabold text-brand-800">كيف تعمل هذه الصفحة؟</p>
          <p className="mt-1">
            كل خيار هنا يقرّر ما يُسمح به وما يُحجب على أجهزتك. لست مضطرًا لفهم كل
            شيء — الخيارات المميّزة بـ
            <span className="mx-1 inline-flex items-center gap-1 rounded-full bg-mint-100 px-2 py-0.5 text-xs font-bold text-mint-700">
              <Sparkles className="size-3" />
              موصى به
            </span>
            مناسبة لمعظم الناس، وأي تغيير يمكن التراجع عنه في أي وقت. لا تنسَ الضغط
            على <span className="font-bold text-brand-700">«حفظ التغييرات»</span> بالأسفل.
          </p>
        </div>
      </div> */}

      {/* Locked protections notice — a self-lockout for recovery. */}
      {/* <div className="flex items-start gap-3 rounded-3xl border border-brand-200 bg-brand-50/60 p-5">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-soft">
          <Lock className="size-5" />
        </span>
        <div className="text-sm leading-7 text-ink-600">
          <p className="font-extrabold text-brand-800">حماية دائمة لا يمكن إيقافها</p>
          <p className="mt-1">
            بعض الإعدادات الأساسية —{" "}
            <span className="font-bold text-brand-700">
              حجب المحتوى الإباحي، البحث الآمن، وضع يوتيوب المقيّد، ومنع وسائل
              التحايل
            </span>{" "}
            — مقفلة عمدًا ولا يمكن تعطيلها. هي حمايتك في لحظات الضعف: حتى لو أردت
            إيقافها، لن تستطيع. الخيارات المقفلة تظهر بعلامة{" "}
            <Lock className="inline size-3.5 align-text-bottom text-brand-500" />.
          </p>
        </div>
      </div> */}

      {/* Short, reassuring note — parents can't break anything, and the core
          child-safety protections stay on no matter what. */}
      <div className="flex items-start gap-3 rounded-3xl border border-brand-200 bg-brand-50/60 p-5">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-soft">
          <Lock className="size-5" />
        </span>
        <div className="text-sm leading-7 text-ink-600">
          <p className="font-extrabold text-brand-800">حماية أساسية دائمة</p>
          <p className="mt-1">
            حجب المحتوى الإباحي والبحث الآمن ومنع وسائل التحايل مفعّلة دائمًا ولا
            يمكن إيقافها — لأمان أطفالك. الخيارات المقفلة تظهر بعلامة{" "}
            <Lock className="inline size-3.5 align-text-bottom text-brand-500" />.
          </p>
          <p className="mt-1">
            {blocksLocked
              ? "إضافة أي حجب تُطبَّق فور الحفظ. أما إيقافه فيحتاج انتظار ٣ أيام، حتى لا تتوقف حمايتك في لحظة ضعف."
              : "بعد تفعيل الحماية على أول جهاز، إيقاف أي حجب محفوظ يحتاج انتظار ٣ أيام."}
          </p>
        </div>
      </div>

      <Section
        title="ما الذي تريد حجبه عن أطفالك؟"
        desc="اختر أنواع المحتوى التي تريد منعها تمامًا عن أجهزة أطفالك."
      >
        <ChipGrid>
          {PARENTAL_CATEGORIES.map((o) => (
            <Chip
              key={o.id}
              active={s.categories.includes(o.id)}
              onClick={() => toggleArray("categories", o.id)}
              title={o.description}
              locked={isLockedCategory(o.id)}
              note={waitNote(`category:${o.id}`)}
            >
              {o.label}
            </Chip>
          ))}
        </ChipGrid>
      </Section>

      <Section
        title="حجب تطبيق معيّن"
        desc="امنع تطبيقًا بعينه مثل تيك توك أو سناب شات، حتى لو لم تحجب فئته كاملة."
      >
        <ChipGrid>
          {visibleApps.map((o) => (
            <Chip
              key={o.id}
              active={s.services.includes(o.id)}
              onClick={() => toggleArray("services", o.id)}
              note={waitNote(`app:${o.id}`)}
            >
              <img
                src={o.img}
                alt=""
                aria-hidden
                width={18}
                height={18}
                loading="lazy"
                className="size-4.5 shrink-0 rounded-sm bg-white object-contain"
              />
              {o.label}
            </Chip>
          ))}
        </ChipGrid>

        {(hiddenAppCount > 0 || showAllApps) && (
          <button
            type="button"
            onClick={() => setShowAllApps((v) => !v)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-white px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:border-brand-200"
          >
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                showAllApps && "rotate-180",
              )}
            />
            {showAllApps ? "عرض أقل" : `عرض المزيد من التطبيقات (${hiddenAppCount}+)`}
          </button>
        )}
      </Section>

      <Section
        title="ضوابط أمان أطفالك"
        desc="إعدادات بسيطة تجعل التصفّح أكثر أمانًا لأطفالك."
      >
        <div className="space-y-3">
          <SwitchRow
            title="تفعيل البحث الآمن"
            desc="يخفي النتائج غير اللائقة تلقائيًا في بحث جوجل وبينج ويوتيوب."
            checked={s.safeSearch}
            onChange={(v) => setBool("safeSearch", v)}
            locked={isLockedControl("safeSearch")}
          />
          <SwitchRow
            title="وضع يوتيوب المقيّد"
            desc="أشد صرامة: يخفي المقاطع الحسّاسة، لكنه يخفي أيضًا كل التعليقات على يوتيوب."
            checked={s.youtubeRestrictedMode}
            onChange={(v) => setBool("youtubeRestrictedMode", v)}
            locked={isLockedControl("youtubeRestrictedMode")}
            note={waitNote("control:youtubeRestrictedMode")}
          />
          <SwitchRow
            title="منع وسائل التحايل"
            desc="يمنع تطبيقات VPN والبروكسي التي تُستخدم للالتفاف على الحجب."
            checked={s.blockBypass}
            onChange={(v) => setBool("blockBypass", v)}
            locked={isLockedControl("blockBypass")}
          />
        </div>
      </Section>

      <Section
        title="الحماية من المواقع الخطيرة"
        desc="تحجب الفيروسات والمواقع الاحتيالية والبرمجيات الخبيثة تلقائيًا. ننصح بإبقائها مفعّلة."
      >
        <div className="space-y-3">
          {basicSecurity.map((o) => (
            <SwitchRow
              key={o.id}
              title={o.label}
              desc={o.description}
              recommended={o.recommended}
              checked={Boolean(s.security[o.id])}
              onChange={() => toggleSecurity(o.id)}
              locked={isLockedSecurity(o.id)}
              note={waitNote(`security:${o.id}`)}
            />
          ))}
        </div>

        {/* Deeper technical protections, hidden by default. */}
        <button
          type="button"
          onClick={() => setShowAdvancedSecurity((v) => !v)}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-white px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:border-brand-200"
        >
          <ChevronDown
            className={cn(
              "size-4 transition-transform",
              showAdvancedSecurity && "rotate-180",
            )}
          />
          {showAdvancedSecurity ? "إخفاء الخيارات المتقدّمة" : "خيارات حماية متقدّمة"}
        </button>

        {showAdvancedSecurity && (
          <div className="mt-3 space-y-3">
            {advancedSecurity.map((o) => (
              <SwitchRow
                key={o.id}
                title={o.label}
                desc={o.description}
                checked={Boolean(s.security[o.id])}
                onChange={() => toggleSecurity(o.id)}
                note={waitNote(`security:${o.id}`)}
              />
            ))}
          </div>
        )}
      </Section>

      {/* Ads/trackers is genuinely useful but technical — tucked behind a reveal
          so a non-technical parent isn't faced with it unless they want it. */}
      <button
        type="button"
        onClick={() => setShowPrivacy((v) => !v)}
        className="flex w-full items-center justify-between gap-3 rounded-3xl border border-border bg-white p-5 text-right shadow-soft transition-colors hover:border-brand-200"
      >
        <span>
          <span className="block font-extrabold text-brand-800">
            حجب الإعلانات والتتبّع
          </span>
          <span className="mt-0.5 block text-sm text-ink-500">
            خيارات إضافية اختيارية — لمنع الإعلانات والمتتبّعات المزعجة.
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-5 shrink-0 text-brand-500 transition-transform",
            showPrivacy && "rotate-180",
          )}
        />
      </button>

      {showPrivacy && (
      <Section
        title="حجب الإعلانات والتتبّع"
        desc="امنع الإعلانات والنوافذ المزعجة والمتتبّعات التي تراقب نشاط أطفالك."
      >
        <p className="mb-1 text-sm font-bold text-brand-700">مستوى الحجب</p>
        <p className="mb-3 text-sm text-ink-500">
          يكفي اختيار خيار واحد — والموصى به مناسب لمعظم الناس.
        </p>
        <div className="space-y-3">
          {PRIVACY_BLOCKLISTS.map((o) => (
            <SwitchRow
              key={o.id}
              title={o.label}
              desc={o.description}
              recommended={o.recommended}
              checked={s.blocklists.includes(o.id)}
              onChange={() => toggleArray("blocklists", o.id)}
            />
          ))}
        </div>

        <p className="mb-1 mt-6 text-sm font-bold text-brand-700">
          منع الأجهزة من تتبّعك
        </p>
        <p className="mb-3 text-sm text-ink-500">
          فعّل ما يخصّ أجهزتك لمنعها من إرسال بيانات استخدامك إلى الشركات المصنّعة.
        </p>
        <ChipGrid>
          {PRIVACY_NATIVES.map((o) => (
            <Chip
              key={o.id}
              active={s.natives.includes(o.id)}
              onClick={() => toggleArray("natives", o.id)}
            >
              {o.label}
            </Chip>
          ))}
        </ChipGrid>

        <div className="mt-6 space-y-3">
          <SwitchRow
            title="حجب المتتبّعات المتخفّية"
            desc="يمنع المتتبّعات التي تتنكّر كأنها جزء من الموقع نفسه."
            checked={s.disguisedTrackers}
            onChange={(v) => setBool("disguisedTrackers", v)}
          />
          <SwitchRow
            title="السماح بروابط الإحالة"
            desc="يبقي روابط العروض والتسويق بالعمولة تعمل دون تعطيل."
            checked={s.allowAffiliate}
            onChange={(v) => setBool("allowAffiliate", v)}
          />
        </div>
      </Section>
      )}

      <Section
        title="مواقع تحجبها دائمًا عن أطفالك"
        desc="أضف موقعًا معيّنًا لحجبه دائمًا على كل الأجهزة، مهما كانت الإعدادات الأخرى."
      >
        <DomainList
          items={s.denylist}
          onAdd={(d) => addDomain("denylist", d)}
          onRemove={(d) => removeDomain("denylist", d)}
          note={(d) => waitNote(`site:${d}`)}
        />
      </Section>

      <Section
        title="مواقع تسمح بها دائمًا"
        desc="أضف مواقع تثق بها لتبقى متاحة دائمًا، حتى لو كانت ضمن فئة محجوبة. لحمايتك من لحظة ضعف، يُفعَّل كل موقع جديد هنا بعد ٢٤ ساعة."
      >
        <DomainList
          items={s.allowlist}
          onAdd={(d) => addDomain("allowlist", d)}
          onRemove={(d) => removeDomain("allowlist", d)}
          note={(d) =>
            waitingAllowlist.includes(d) || !initial.allowlist.includes(d) ? "يُفعَّل خلال ٢٤ ساعة" : undefined
          }
        />
      </Section>

      {asking && (
        <BlockOffDialog
          key={asking}
          name={labelOf(asking)}
          leftMs={waits.find((w) => w.block === asking)?.leftMs ?? null}
          pending={pending}
          error={askError}
          onStep={answerAsk}
          onClose={() => setAsking(null)}
        />
      )}

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/40 glass">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <span className="text-sm font-bold">
            {status === "saved" ? (
              <span className="text-mint-700">✓ تم حفظ التغييرات بنجاح</span>
            ) : status === "error" ? (
              <span className="text-red-600">تعذّر حفظ بعض الإعدادات، حاول مجددًا</span>
            ) : (
              <span className="text-ink-500">
                {blocksLocked ? "بعد الحفظ، إيقاف أي حجب يحتاج ٣ أيام" : "اضغط للحفظ — تُطبّق على أجهزتك فورًا"}
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-brand-500 px-7 py-2.5 font-bold text-white shadow-soft transition-all hover:bg-brand-600 active:scale-[0.98] disabled:opacity-60"
          >
            {pending ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <ShieldCheck className="size-5" />
            )}
            حفظ التغييرات
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Pieces ───────────────────────────────────────── */

function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-6">
      <h2 className="text-lg font-extrabold text-brand-800">{title}</h2>
      {desc && <p className="mt-1 text-sm text-ink-500">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ChipGrid({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-2.5">{children}</div>;
}

function Chip({
  active,
  onClick,
  children,
  title,
  locked,
  note,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
  locked?: boolean;
  note?: string;
}) {
  return (
    <button
      type="button"
      onClick={locked ? undefined : onClick}
      aria-pressed={active}
      aria-disabled={locked}
      title={locked ? "إعداد مقفل — لا يمكن تعطيله" : title}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition-all",
        active
          ? "border-teal-400 bg-teal-400 text-white shadow-soft"
          : "border-border bg-white text-ink-600 hover:border-brand-200",
        locked && "cursor-not-allowed opacity-95",
      )}
    >
      {locked ? (
        <Lock className="size-3.5" strokeWidth={2.5} />
      ) : (
        active && <Check className="size-4" strokeWidth={3} />
      )}
      {children}
      {note && <WaitBadge>{note}</WaitBadge>}
    </button>
  );
}

/** Something about this item is waiting to take effect. */
function WaitBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-sans text-[11px] font-bold text-amber-800">
      {children}
    </span>
  );
}

function SwitchRow({
  title,
  desc,
  checked,
  onChange,
  recommended,
  locked,
  note,
}: {
  title: string;
  desc?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  recommended?: boolean;
  locked?: boolean;
  note?: string;
}) {
  return (
    <button
      type="button"
      onClick={locked ? undefined : () => onChange(!checked)}
      aria-pressed={checked}
      aria-disabled={locked}
      className={cn(
        "flex w-full items-center gap-4 rounded-2xl border-2 p-3.5 text-right transition-all",
        checked ? "border-teal-300 bg-teal-50/50" : "border-border bg-white hover:border-brand-200",
        locked && "cursor-not-allowed border-brand-200 bg-brand-50/40",
      )}
    >
      <span className="flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-brand-800">{title}</span>
          {locked ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-700">
              <Lock className="size-3" />
              مقفل
            </span>
          ) : (
            recommended && (
              <span className="inline-flex items-center gap-1 rounded-full bg-mint-100 px-2 py-0.5 text-xs font-bold text-mint-700">
                <Sparkles className="size-3" />
                موصى به
              </span>
            )
          )}
          {note && <WaitBadge>{note}</WaitBadge>}
        </span>
        {desc && <span className="mt-0.5 block text-sm text-ink-500">{desc}</span>}
      </span>
      {locked ? (
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
          <Lock className="size-3.5" />
        </span>
      ) : (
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
      )}
    </button>
  );
}

function DomainList({
  items,
  onAdd,
  onRemove,
  note,
}: {
  items: string[];
  onAdd: (d: string) => void;
  onRemove: (d: string) => void;
  /** What an entry is waiting for, if anything. */
  note?: (d: string) => string | undefined;
}) {
  const [value, setValue] = useState("");

  function submit() {
    onAdd(value);
    setValue("");
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          dir="ltr"
          placeholder="youtube.com"
          className="w-full rounded-xl border-2 border-border bg-surface-muted px-4 py-2.5 text-brand-800 outline-none transition-colors placeholder:text-ink-300 focus:border-teal-400 focus:bg-white"
        />
        <button
          type="button"
          onClick={submit}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-600"
        >
          <Plus className="size-4" />
          إضافة
        </button>
      </div>
      <p className="mt-2 text-xs text-ink-400">
        اكتب اسم الموقع فقط بدون https، مثل: youtube.com ثم اضغط «إضافة».
      </p>
      {items.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {items.map((d) => (
            <span
              key={d}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1.5 font-latin text-sm font-semibold text-brand-700"
            >
              {d}
              {note?.(d) && <WaitBadge>{note(d)}</WaitBadge>}
              <button
                type="button"
                onClick={() => onRemove(d)}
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
  );
}
