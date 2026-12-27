"use client";

import { useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { ChevronDown, Hourglass, Info, Lock, Search } from "lucide-react";
import { APP_SERVICES, isAlwaysBlockedApp } from "@/lib/nextdns";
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
  type NextDnsOption,
} from "@/lib/nextdns-settings";
import { blockKeys, formatWait, withoutBlock, type BlockKey, type BlockStep, type BlockWait } from "@/lib/block-wait";
import { Panel, btn, field as fieldClass, num } from "@/components/app-ui/kit";
import { BlockOffDialog } from "@/components/dashboard/block-off-dialog";
import { appCategories, blockLabel as labelOf, coveredBy } from "@/components/dashboard/blocks";
import { LeaveGuard } from "@/components/dashboard/leave-guard";
import { SaveBar } from "@/components/dashboard/save-bar";
import { Rows, SiteList, SwitchRow, type Mark } from "@/components/dashboard/settings-parts";
import { SWITCH_LABELS, settingsChanges, type ListField, type SettingsTab, type SwitchField } from "@/components/dashboard/settings-changes";
import { changeBlock, saveNextDnsSettings } from "@/app/dashboard/profiles/[id]/actions";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const TABS: { id: SettingsTab; label: string }[] = [
  { id: "content", label: "المحتوى" },
  { id: "apps", label: "التطبيقات" },
  { id: "sites", label: "المواقع" },
  { id: "safety", label: "الأمان" },
  { id: "ads", label: "الإعلانات" },
];

export function ProfileSettings({
  nextDnsId,
  initial,
  waitingAllowlist = [],
  blocksLocked = false,
  isAdmin = false,
  initialWaits = [],
  initialLocks = [],
}: {
  nextDnsId: string;
  initial: EditableSettings;
  /** Allowlist entries still in their waiting period (not live yet). */
  waitingAllowlist?: string[];
  /** Switching a saved block off has to wait. */
  blocksLocked?: boolean;
  /** Support: nothing waits. */
  isAdmin?: boolean;
  /** Requests already made to switch a block off. */
  initialWaits?: BlockWait[];
  /** Blocks locked for good: only support can switch them off. */
  initialLocks?: BlockKey[];
}) {
  const [tab, setTab] = useTab();
  // Locked protections show as on from the start; if the server doesn't have one
  // yet, it's listed as a change so a save turns it on.
  const [s, setS] = useState<EditableSettings>(() => enforceLockedSettings(initial));
  // What the server has: a block in here can't just be switched off.
  const [saved, setSaved] = useState(initial);
  const savedBlocks = useMemo(() => blockKeys(saved), [saved]);
  // Allowed sites that already work. New ones wait a day after saving.
  const [liveSites, setLiveSites] = useState(() => initial.allowlist.filter((d) => !waitingAllowlist.includes(d)));
  const [waits, setWaits] = useState(initialWaits);
  const [locks, setLocks] = useState(initialLocks);
  const heldForGood = (block: BlockKey) => !isAdmin && locks.includes(block);
  const [asking, setAsking] = useState<BlockKey | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const changes = useMemo(() => settingsChanges(saved, s), [saved, s]);
  const changed = useMemo(() => new Set(changes.map((c) => c.key)), [changes]);
  const dirty = changes.some((c) => !c.locked);

  function edit(change: (prev: EditableSettings) => EditableSettings) {
    setFailed(false);
    setS(change);
  }

  /** True when switching this off opens the wait instead of editing. */
  function mustWait(block: BlockKey): boolean {
    if (!blocksLocked || !savedBlocks.has(block)) return false;
    ask(block);
    return true;
  }
  function ask(block: BlockKey) {
    setAskError(null);
    setAsking(block);
  }

  function answerAsk(step: BlockStep) {
    if (!asking) return;
    const block = asking;
    startTransition(async () => {
      const res = await changeBlock(nextDnsId, block, step).catch(() => ({ ok: false, reason: "failed" }) as const);
      if (!res.ok) {
        setAskError(res.reason === "too-early" ? "لم تنتهِ المدة بعد." : "تعذّر تنفيذ الطلب. حاول مرة أخرى.");
        return;
      }
      setWaits(res.waits);
      setAsking(null);
      if (res.off) {
        setSaved((prev) => withoutBlock(prev, block));
        setS((prev) => withoutBlock(prev, block));
        toast(`تم إيقاف «${labelOf(block)}»`);
      } else {
        toast(step === "request" ? "بدأت مدة الانتظار، والحماية تعمل" : "أُلغي الطلب، والحماية باقية");
      }
    });
  }

  function toggleList(field: Exclude<ListField, "denylist" | "allowlist">, id: string) {
    // Locked categories (e.g. porn) can never be removed.
    if (field === "categories" && (isLockedCategory(id) || heldForGood(`category:${id}`))) return;
    if (field === "services" && (isAlwaysBlockedApp(id) || heldForGood(`app:${id}`))) return;
    if (s[field].includes(id)) {
      if (field === "categories" && mustWait(`category:${id}`)) return;
      if (field === "services" && mustWait(`app:${id}`)) return;
    }
    edit((prev) => ({
      ...prev,
      [field]: prev[field].includes(id) ? prev[field].filter((x) => x !== id) : [...prev[field], id],
    }));
  }

  function toggleSwitch(field: SwitchField) {
    // Locked controls (safe search, bypass) stay on.
    if (isLockedControl(field)) return;
    if (s[field] && mustWait(`control:${field}`)) return;
    edit((prev) => ({ ...prev, [field]: !prev[field] }));
  }

  function toggleSecurity(id: string) {
    // Locked security protections (e.g. csam) can never be turned off.
    if (isLockedSecurity(id)) return;
    if (s.security[id] && mustWait(`security:${id}`)) return;
    edit((prev) => ({ ...prev, security: { ...prev.security, [id]: !prev.security[id] } }));
  }

  function addSite(field: "denylist" | "allowlist", site: string) {
    edit((prev) => (prev[field].includes(site) ? prev : { ...prev, [field]: [...prev[field], site] }));
  }
  function removeSite(field: "denylist" | "allowlist", site: string) {
    if (field === "denylist" && mustWait(`site:${site}`)) return;
    edit((prev) => ({ ...prev, [field]: prev[field].filter((d) => d !== site) }));
  }

  function save(): Promise<boolean> {
    return new Promise((resolve) => {
      startTransition(async () => {
        // Only the locks this page showed and that were switched off on it.
        const opened = isAdmin ? locks.filter((b) => !blockKeys(s).has(b)) : [];
        const res = await saveNextDnsSettings(nextDnsId, s, opened).catch((): { ok: boolean; settings?: EditableSettings } => ({ ok: false }));
        setFailed(!res.ok);
        if (res.ok) {
          const now = res.settings ?? s;
          setSaved(now);
          setLocks((prev) => prev.filter((b) => !opened.includes(b)));
          setLiveSites((prev) => prev.filter((d) => now.allowlist.includes(d)));
          if (res.settings) {
            // The server put back blocks this page no longer had on.
            setS(res.settings);
            toast("تم الحفظ، وبقي ما كان محجوبًا كما هو");
          } else {
            toast("تم حفظ التغييرات");
          }
        } else {
          toast("تعذّر حفظ التغييرات. حاول مرة أخرى", "error");
        }
        resolve(res.ok);
      });
    });
  }

  /** What sits beside an item: a standing request first, then "not saved yet". */
  function markOf(changeKey: string, block?: BlockKey): Mark {
    const wait = block && waits.find((w) => w.block === block);
    if (block && locks.includes(block)) {
      return { tone: "wait", text: isAdmin ? "قفله صاحب الحماية نهائيًا" : "مقفول نهائيًا" };
    }
    if (wait) return { tone: "wait", text: wait.leftMs > 0 ? `باقي ${formatWait(wait.leftMs)}` : "انتهت المدة" };
    return changed.has(changeKey) ? { tone: "info", text: "لم يُحفظ" } : undefined;
  }

  const switchRow = (field: SwitchField, desc: string) => (
    <SwitchRow
      key={field}
      title={SWITCH_LABELS[field]}
      desc={desc}
      on={s[field]}
      onToggle={() => toggleSwitch(field)}
      locked={isLockedControl(field)}
      mark={markOf(field, `control:${field}`)}
    />
  );
  const securityRow = (o: NextDnsOption) => (
    <SwitchRow
      key={o.id}
      title={o.label}
      desc={o.description}
      recommended={o.recommended}
      on={Boolean(s.security[o.id])}
      onToggle={() => toggleSecurity(o.id)}
      locked={isLockedSecurity(o.id)}
      mark={markOf(`security:${o.id}`, `security:${o.id}`)}
    />
  );

  return (
    <>
      <div className={cn("space-y-5", changes.length > 0 && "pb-32 sm:pb-20")}>
        <p className="flex items-start gap-2.5 text-sm leading-6 text-ink-600">
          <Lock className="mt-0.5 size-4.5 shrink-0 text-brand-500" />
          <span className="text-pretty">
            ما بجانبه قفل حماية أساسية لا تتوقف.{" "}
            {isAdmin
              ? "أنت من فريق وقاية، فتغييراتك هنا تُطبّق دون انتظار."
              : blocksLocked
                ? "إضافة حجب تعمل بعد الحفظ، وإيقافه يحتاج انتظار ٣ أيام حتى لا تتوقف الحماية في لحظة ضعف."
                : "بعد تشغيل الحماية على أول جهاز، إيقاف أي حجب محفوظ يحتاج انتظار ٣ أيام."}
          </span>
        </p>

        {locks.length > 0 && (
          <p className="flex items-start gap-2.5 rounded-2xl bg-brand-50 px-4 py-3 text-sm leading-6 text-brand-800">
            <Lock className="mt-0.5 size-4.5 shrink-0 text-brand-500" />
            <span>
              {isAdmin
                ? "ما عليه «قفله صاحب الحماية نهائيًا» لا يستطيع هو إيقافه. لو أوقفته هنا وحفظت، يُفتح القفل."
                : "ما قفلته نهائيًا من التطبيق لا يتوقف من هنا. لو احتجت فتحه، راسلنا من «تواصل معنا» في التطبيق."}
            </span>
          </p>
        )}

        {waits.length > 0 && <Waiting waits={waits} onOpen={ask} />}

        <TabBar tab={tab} onTab={setTab} marked={new Set(changes.map((c) => c.tab))} />

        <div role="tabpanel" id="settings-panel" aria-labelledby={`tab-${tab}`} className="space-y-5">
          {tab === "content" && (
            <>
              <Panel title="أنواع المحتوى" desc="شغّل ما تريد حجبه كله، بمواقعه وتطبيقاته." flush>
                <Rows>
                  {PARENTAL_CATEGORIES.map((o) => (
                    <SwitchRow
                      key={o.id}
                      title={o.label}
                      desc={o.description}
                      on={s.categories.includes(o.id)}
                      onWord="محجوب"
                      offWord="مسموح"
                      onToggle={() => toggleList("categories", o.id)}
                      locked={isLockedCategory(o.id) || heldForGood(`category:${o.id}`)}
                      mark={markOf(`categories:${o.id}`, `category:${o.id}`)}
                    />
                  ))}
                </Rows>
              </Panel>
              <Panel title="البحث ويوتيوب" flush>
                <Rows>
                  {switchRow("safeSearch", "يخفي النتائج غير اللائقة في بحث جوجل وبينج ويوتيوب.")}
                  {switchRow("youtubeRestrictedMode", "يخفي المقاطع الحسّاسة، ويخفي معها كل التعليقات على يوتيوب.")}
                  {switchRow("blockBypass", "يمنع برامج VPN والبروكسي التي تُستخدم للالتفاف على الحجب.")}
                </Rows>
              </Panel>
            </>
          )}

          {tab === "apps" && (
            <Apps
              selected={s.services}
              saved={saved.services}
              categories={s.categories}
              onToggle={(id) => toggleList("services", id)}
              markOf={(id) => markOf(`services:${id}`, `app:${id}`)}
              isLocked={(id) => isAlwaysBlockedApp(id) || heldForGood(`app:${id}`)}
            />
          )}

          {tab === "sites" && (
            <>
              <Panel title="مواقع محجوبة دائمًا" desc="تُحجب مهما كانت بقية الإعدادات." flush>
                <SiteList
                  label="احجب موقعًا"
                  items={s.denylist}
                  onAdd={(d) => addSite("denylist", d)}
                  onRemove={(d) => removeSite("denylist", d)}
                  isLocked={(d) => heldForGood(`site:${d}`)}
                  mark={(d) => markOf(`denylist:${d}`, `site:${d}`)}
                  empty="لم تضف أي موقع. ما اخترته في «المحتوى» و«التطبيقات» محجوب من غير أن تكتبه هنا."
                />
              </Panel>
              <Panel
                title="مواقع مسموحة دائمًا"
                desc={
                  isAdmin
                    ? "تفتح حتى لو كانت ضمن محتوى محجوب. كل موقع جديد يعمل بعد ٢٤ ساعة من الحفظ."
                    : "تفتح حتى لو كانت ضمن محتوى محجوب. لو وجدت موقعًا نافعًا محجوبًا، راسلنا من صفحة المساعدة ونراجعه، حتى لا يُفتح شيء في لحظة ضعف."
                }
                flush
              >
                <SiteList
                  label="اسمح بموقع"
                  items={s.allowlist}
                  onAdd={isAdmin ? (d) => addSite("allowlist", d) : undefined}
                  onRemove={(d) => removeSite("allowlist", d)}
                  mark={(d) =>
                    markOf(`allowlist:${d}`) ?? (liveSites.includes(d) ? undefined : { tone: "wait", text: "يعمل خلال ٢٤ ساعة" })
                  }
                  empty="لا توجد مواقع مسموحة."
                />
              </Panel>
            </>
          )}

          {tab === "safety" && (
            <Panel title="المواقع الخطيرة" desc="حماية من الاحتيال والفيروسات. ننصح بإبقائها مفعّلة." flush>
              <Rows>{SECURITY_OPTIONS.filter((o) => !o.advanced).map(securityRow)}</Rows>
              <More
                label="حماية إضافية"
                hint={`${num(SECURITY_OPTIONS.filter((o) => o.advanced && s.security[o.id]).length)} من ${num(SECURITY_OPTIONS.filter((o) => o.advanced).length)} مفعّلة`}
              >
                <Rows>{SECURITY_OPTIONS.filter((o) => o.advanced).map(securityRow)}</Rows>
              </More>
            </Panel>
          )}

          {tab === "ads" && (
            <>
              <Panel title="حجب الإعلانات والتتبّع" desc="اختياري. اختيار واحد يكفي، والأول يناسب معظم الناس." flush>
                <Rows>
                  {PRIVACY_BLOCKLISTS.map((o) => (
                    <SwitchRow
                      key={o.id}
                      title={o.label}
                      desc={o.description}
                      recommended={o.recommended}
                      on={s.blocklists.includes(o.id)}
                      onToggle={() => toggleList("blocklists", o.id)}
                      mark={markOf(`blocklists:${o.id}`)}
                    />
                  ))}
                  {switchRow("disguisedTrackers", "يمنع المتتبّعات التي تتنكّر كأنها جزء من الموقع نفسه.")}
                  {switchRow("allowAffiliate", "تبقى روابط العروض والتسويق بالعمولة تعمل.")}
                </Rows>
              </Panel>
              <Panel title="تتبّع الشركات المصنّعة" desc="يمنع الجهاز من إرسال بيانات استخدامه إلى الشركة. شغّل ما يخص أجهزتك." flush>
                <Rows className="sm:grid sm:grid-cols-2">
                  {PRIVACY_NATIVES.map((o) => (
                    <SwitchRow
                      key={o.id}
                      title={o.label}
                      on={s.natives.includes(o.id)}
                      onToggle={() => toggleList("natives", o.id)}
                      mark={markOf(`natives:${o.id}`)}
                    />
                  ))}
                </Rows>
              </Panel>
            </>
          )}
        </div>
      </div>

      {asking && (
        <BlockOffDialog
          key={asking}
          name={labelOf(asking)}
          alsoIn={asking.startsWith("app:") ? coveredBy(asking.slice(4), saved.categories) : undefined}
          leftMs={waits.find((w) => w.block === asking)?.leftMs ?? null}
          pending={pending}
          error={askError}
          onStep={answerAsk}
          onClose={() => setAsking(null)}
        />
      )}

      {changes.length > 0 && (
        <SaveBar
          changes={changes}
          waitsLater={blocksLocked && changes.some((c) => c.addsBlock && !c.locked)}
          pending={pending}
          failed={failed}
          onSave={save}
          onUndo={(c) => edit(c.undo)}
          onUndoAll={() => edit(() => enforceLockedSettings(saved))}
        />
      )}
      {dirty && <LeaveGuard pending={pending} onSave={save} />}
    </>
  );
}

/* ── Tabs ── */

const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/** The open tab lives in the address, so a refresh or a link lands on it. */
function useTab(): [SettingsTab, (tab: SettingsTab) => void] {
  const hash = useSyncExternalStore(subscribeHash, () => location.hash.slice(1), () => "");
  const tab = TABS.find((t) => t.id === hash)?.id ?? "content";
  return [
    tab,
    (next) => {
      history.replaceState(history.state, "", `#${next}`);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      const top = document.getElementById("settings-tabs");
      // Deep in a long list, the next tab should open at its own start.
      if (top && window.scrollY > top.offsetTop) top.scrollIntoView();
    },
  ];
}

function TabBar({ tab, onTab, marked }: { tab: SettingsTab; onTab: (t: SettingsTab) => void; marked: Set<SettingsTab> }) {
  function onKey(e: React.KeyboardEvent) {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length].id;
    onTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  }
  return (
    <>
      <div id="settings-tabs" className="scroll-mt-16 lg:scroll-mt-2" />
      <div className="sticky top-15 z-20 -mx-4 bg-surface-muted px-4 py-2 sm:-mx-6 sm:px-6 lg:top-0 lg:mx-0 lg:px-0">
        <div role="tablist" aria-label="أقسام الإعدادات" onKeyDown={onKey} className="flex gap-1 overflow-x-auto rounded-2xl bg-ink-100 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={t.id === tab}
              aria-controls="settings-panel"
              tabIndex={t.id === tab ? 0 : -1}
              onClick={() => onTab(t.id)}
              className={cn(
                "relative min-h-11 flex-1 whitespace-nowrap rounded-xl px-1.5 text-sm font-bold transition-colors sm:px-4",
                t.id === tab ? "bg-white text-brand-800 shadow-soft" : "text-ink-600 hover:text-brand-700",
              )}
            >
              {t.label}
              {marked.has(t.id) && (
                <span className="absolute inset-e-1.5 top-1.5 size-2 rounded-full bg-brand-400">
                  <span className="sr-only">فيه تغييرات لم تُحفظ</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/* ── Sections ── */

/** Every request to switch a block off, in one place. */
function Waiting({ waits, onOpen }: { waits: BlockWait[]; onOpen: (block: BlockKey) => void }) {
  return (
    <section className="rounded-2xl bg-amber-50 ring-1 ring-amber-200">
      <h2 className="flex items-center gap-2.5 px-5 pb-1 pt-4 font-extrabold text-brand-800">
        <Hourglass className="size-5 text-amber-800" />
        طلبات إيقاف في الانتظار
      </h2>
      <ul className="divide-y divide-amber-200! px-5 pb-2">
        {waits.map((w) => (
          <li key={w.block} className="flex items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block break-words font-bold text-brand-800">
                <bdi>{labelOf(w.block)}</bdi>
              </span>
              <span className="block text-sm leading-6 text-ink-700">
                {w.leftMs > 0 ? `محجوب حتى الآن. باقي ${formatWait(w.leftMs)}` : "انتهت المدة. أوقفه أو أبقِ الحماية"}
              </span>
            </span>
            <button type="button" onClick={() => onOpen(w.block)} className={btn("outline", "shrink-0 px-4")}>
              {w.leftMs > 0 ? "إلغاء الطلب" : "قرّر الآن"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Apps({
  selected,
  saved,
  categories,
  onToggle,
  markOf,
  isLocked,
}: {
  selected: string[];
  saved: string[];
  /** Blocked kinds of content: some cover many apps. */
  categories: string[];
  onToggle: (id: string) => void;
  markOf: (id: string) => Mark;
  isLocked: (id: string) => boolean;
}) {
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const q = query.trim().toLowerCase();
  // Blocked first, by what's saved, so a row doesn't jump away when it's touched. The locked
  // ones come last: there is nothing to choose there.
  const rank = (id: string) => (isLocked(id) ? 2 : saved.includes(id) ? 0 : 1);
  const sorted = [...APP_SERVICES].sort((a, b) => rank(a.id) - rank(b.id));
  const shown = q
    ? sorted.filter((a) => a.label.toLowerCase().includes(q) || a.id.includes(q))
    : sorted.filter((a) => all || a.popular || selected.includes(a.id));
  const hidden = APP_SERVICES.length - shown.length;
  const groups = appCategories(categories);
  const kinds = groups.map((c) => c.label);
  // Dating is narrow. The others reach apps we can't list for sure.
  const unsure = groups.some((c) => c.id !== "dating");

  return (
    <Panel
      title="تطبيقات بعينها"
      desc={selected.length > 0 ? `اخترت حجب ${num(selected.length)} من ${num(APP_SERVICES.length)}.` : "اختر ما تريد حجبه من القائمة."}
      flush
    >
      <div className="space-y-3 px-5 pb-5">
        <div className="relative">
          <Search className="pointer-events-none absolute inset-s-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="ابحث عن تطبيق"
            placeholder="ابحث بالإنجليزية، مثل TikTok"
            className={cn(fieldClass, "ps-11")}
          />
        </div>
        {kinds.length > 0 && (
          <p className="flex items-start gap-2 text-sm leading-6 text-ink-600">
            <Info className="mt-0.5 size-4.5 shrink-0 text-brand-400" />
            <span>
              حجبت «{kinds.join("» و«")}» من قسم المحتوى، وهذا يشمل تطبيقات أخرى غير المختارة هنا. لفتح تطبيق منها، أوقف نوعه من
              «المحتوى» أولًا.
            </span>
          </p>
        )}
      </div>
      {shown.length === 0 ? (
        <p className="border-t border-border px-5 py-8 text-center leading-7 text-ink-600">
          لم نجد «{query.trim()}». جرّب اسمه بالإنجليزية، أو احجب موقعه من قسم «المواقع».
        </p>
      ) : (
        <Rows className="sm:grid sm:grid-cols-2">
          {shown.map((o) => {
            const on = selected.includes(o.id);
            const kind = coveredBy(o.id, categories);
            return (
              <SwitchRow
                key={o.id}
                title={o.label}
                locked={isLocked(o.id)}
                desc={
                  isAlwaysBlockedApp(o.id)
                    ? "محجوب للجميع، لأنه يعرض محتوى إباحيًا."
                    : kind && (on ? `ومحجوب أيضًا ضمن «${kind}»` : `محجوب ضمن «${kind}»`)
                }
                logo={o.img}
                ltr
                on={on || Boolean(kind)}
                covered={!on && Boolean(kind)}
                onWord="محجوب"
                offWord={unsure ? "غير مختار" : "مسموح"}
                onToggle={() => onToggle(o.id)}
                mark={markOf(o.id)}
              />
            );
          })}
        </Rows>
      )}
      {!q && (all || hidden > 0) && (
        <div className="border-t border-border p-3">
          <button type="button" onClick={() => setAll((v) => !v)} className={btn("outline", "w-full border-transparent!")}>
            {all ? "اعرض الأشهر فقط" : `اعرض ${num(hidden)} تطبيقًا آخر`}
            <ChevronDown className={cn("size-4.5 transition-transform", all && "rotate-180")} />
          </button>
        </div>
      )}
    </Panel>
  );
}

function More({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <details className="group border-t border-border">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 font-bold text-brand-700 hover:bg-surface-muted [&::-webkit-details-marker]:hidden">
        <span className="flex-1">{label}</span>
        <span className="text-sm font-normal text-ink-600">{hint}</span>
        <ChevronDown className="size-5 text-ink-500 transition-transform group-open:rotate-180" />
      </summary>
      {children}
    </details>
  );
}
