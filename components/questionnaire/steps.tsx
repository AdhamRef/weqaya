"use client";

import { useState } from "react";
import { Ban, ChevronDown, Minus, Plus, X } from "lucide-react";
import { btn, field, num } from "@/components/app-ui/kit";
import { ChoiceRow, GroupTitle, SwitchList, SwitchRow } from "@/components/questionnaire/parts";
import { Icon } from "@/components/icon";
import { APP_SERVICES } from "@/lib/nextdns";
import { ROUTER_PROFILE_LIST } from "@/lib/routers";
import {
  DEVICE_LANGUAGE_LABELS,
  WINDOWS_VERSION_LABELS,
  type BlockCategory,
  type Device,
  type DeviceLanguage,
  type RouterType,
  type WindowsVersion,
} from "@/lib/types";
import { cn } from "@/lib/utils";

/** "example.com" out of whatever was typed or pasted; null when it isn't a site. */
export function toDomain(raw: string): string | null {
  const domain = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/^\*\./, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain) ? domain : null;
}

/** Apps a whole category already blocks. Same rule as the app's appsCoveredBy. */
const COVERED: Partial<Record<BlockCategory, string[]>> = {
  social: ["facebook", "instagram", "tiktok", "twitter"],
  streaming: ["youtube", "netflix"],
};

/* ── Apps, sites, and two switches ── */

export function AppsStep({
  block,
  apps,
  onApp,
  denylist,
  onDenylist,
  safeSearch,
  onSafeSearch,
  blockBypass,
  onBlockBypass,
}: {
  block: BlockCategory[];
  apps: string[];
  onApp: (id: string) => void;
  denylist: string[];
  onDenylist: (list: string[]) => void;
  safeSearch: boolean;
  onSafeSearch: () => void;
  blockBypass: boolean;
  onBlockBypass: () => void;
}) {
  const [all, setAll] = useState(false);
  const covered = block.flatMap((c) => COVERED[c] ?? []);
  // Anything already blocked stays visible, so a choice never disappears.
  const shown = APP_SERVICES.filter((a, i) => all || i < 12 || apps.includes(a.id));

  return (
    <div className="space-y-10">
      <section>
        {covered.length > 0 && (
          <p className="mb-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm font-semibold leading-6 text-brand-700">
            بعض التطبيقات محجوبة بالفعل ضمن اختيارك في «ما نحجبه».
          </p>
        )}
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {shown.map((app) => {
            const inCategory = covered.includes(app.id);
            const blocked = inCategory || apps.includes(app.id);
            return (
              <button
                key={app.id}
                type="button"
                aria-pressed={blocked}
                disabled={inCategory}
                onClick={() => onApp(app.id)}
                className={cn(
                  "flex min-w-0 flex-col items-center gap-2 rounded-2xl border-2 px-2 pb-3 pt-4 transition-[border-color,background-color,transform] duration-200 enabled:active:scale-[.97]",
                  blocked ? "border-red-500 bg-red-50" : "border-transparent bg-white shadow-soft ring-1 ring-border hover:ring-brand-200",
                )}
              >
                <span className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={app.img} alt="" width={36} height={36} loading="lazy" className={cn("size-9 rounded-lg object-contain", blocked && "opacity-60")} />
                  {blocked && (
                    <span className="absolute -bottom-1.5 -inset-e-1.5 flex size-5.5 items-center justify-center rounded-full bg-white text-red-600">
                      <Ban className="size-4.5" strokeWidth={2.75} />
                    </span>
                  )}
                </span>
                <span className="block w-full truncate text-center font-latin text-sm font-semibold text-brand-800">{app.label}</span>
                <span className={cn("text-xs font-bold", blocked ? "text-red-700" : "text-ink-500")}>{blocked ? "محجوب" : "مسموح"}</span>
              </button>
            );
          })}
        </div>
        {(all || shown.length < APP_SERVICES.length) && (
          <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={btn("outline", "mt-4 w-full sm:w-auto")}>
            <ChevronDown className={cn("size-4 transition-transform", all && "rotate-180")} />
            {all ? "عرض أقل" : "عرض تطبيقات أكثر"}
          </button>
        )}
      </section>

      <section>
        <GroupTitle>حماية إضافية</GroupTitle>
        <SwitchList>
          <SwitchRow
            icon="Search"
            title="البحث الآمن"
            description="يخفي النتائج غير اللائقة من جوجل وبينج ويوتيوب."
            checked={safeSearch}
            onChange={onSafeSearch}
          />
          <SwitchRow
            icon="Lock"
            title="منع التحايل على الحجب"
            description="يمنع تطبيقات VPN والبروكسي التي تتجاوز الحماية."
            checked={blockBypass}
            onChange={onBlockBypass}
          />
        </SwitchList>
      </section>

      <SiteList list={denylist} onChange={onDenylist} />
    </div>
  );
}

function SiteList({ list, onChange }: { list: string[]; onChange: (list: string[]) => void }) {
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);

  function add() {
    const domain = toDomain(value);
    if (!domain) {
      setInvalid(value.trim() !== "");
      return;
    }
    if (!list.includes(domain)) onChange([...list, domain]);
    setValue("");
  }

  return (
    <section>
      <GroupTitle hint="موقع بعينه تريد حجبه دائمًا. اختياري.">
        <label htmlFor="site">حجب موقع معيّن</label>
      </GroupTitle>
      <div className="flex gap-2">
        <input
          id="site"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setInvalid(false);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            add();
          }}
          dir="ltr"
          inputMode="url"
          autoCapitalize="none"
          placeholder="example.com"
          aria-invalid={invalid}
          aria-describedby={invalid ? "site-error" : undefined}
          className={cn(field, "min-h-12 min-w-0 flex-1 font-latin")}
        />
        <button type="button" onClick={add} className={btn("soft", "min-h-12")}>
          <Plus className="size-4" />
          أضف
        </button>
      </div>
      {invalid && (
        <p id="site-error" role="alert" className="mt-2 text-sm font-bold text-red-700">
          اكتب اسم الموقع هكذا: example.com
        </p>
      )}
      {list.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {list.map((d) => (
            <li key={d} className="inline-flex max-w-full items-center rounded-full bg-white ps-4 shadow-soft ring-1 ring-border">
              <span dir="ltr" className="truncate font-latin text-sm font-semibold text-brand-800">
                {d}
              </span>
              <button
                type="button"
                onClick={() => onChange(list.filter((x) => x !== d))}
                aria-label={`إزالة ${d}`}
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink-500 hover:text-red-600"
              >
                <X className="size-4" strokeWidth={2.5} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ── What the setup guide needs to know ── */

export function DetailsStep({
  langDevices,
  deviceMeta,
  langOf,
  onLang,
  windows,
  onWindows,
  router,
  onRouter,
}: {
  langDevices: Device[];
  deviceMeta: Record<string, { label: string; icon: string }>;
  langOf: (d: Device) => DeviceLanguage;
  onLang: (d: Device, l: DeviceLanguage) => void;
  /** Null when there is no such device. */
  windows: WindowsVersion | null;
  onWindows: (v: WindowsVersion) => void;
  router: RouterType | null;
  onRouter: (r: RouterType) => void;
}) {
  return (
    <div className="space-y-10">
      {langDevices.length > 0 && (
        <section>
          <GroupTitle hint="لنكتب لك أسماء الأزرار كما تراها على جهازك.">بأي لغة يعمل جهازك؟</GroupTitle>
          <div className="divide-y divide-border rounded-2xl bg-white shadow-soft ring-1 ring-border">
            {langDevices.map((d) => (
              <div key={d} className="flex flex-wrap items-center gap-x-3.5 gap-y-3 px-4 py-3.5 sm:px-5">
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                  <Icon name={deviceMeta[d]?.icon ?? "Smartphone"} className="size-5.5" strokeWidth={1.75} />
                </span>
                <span className="flex-1 whitespace-nowrap font-bold text-brand-800">{deviceMeta[d]?.label ?? d}</span>
                <span role="group" aria-label={`لغة ${deviceMeta[d]?.label ?? d}`} className="grid grid-cols-2 gap-1 rounded-xl bg-ink-100 p-1">
                  {(["ar", "en"] as DeviceLanguage[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={langOf(d) === l}
                      onClick={() => onLang(d, l)}
                      className={cn(
                        "min-h-11 rounded-lg px-4 text-sm font-bold transition-colors",
                        langOf(d) === l ? "bg-white text-brand-800 shadow-soft" : "text-ink-600 hover:text-brand-700",
                      )}
                    >
                      {DEVICE_LANGUAGE_LABELS[l]}
                    </button>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {windows && (
        <section>
          <GroupTitle hint="لا تعرف؟ اترك ويندوز 11، وتقدر تغيّره من صفحة التركيب.">أي إصدار ويندوز عندك؟</GroupTitle>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(["win11", "win10", "win8", "win7"] as WindowsVersion[]).map((v) => (
              <ChoiceRow key={v} active={windows === v} onClick={() => onWindows(v)}>
                {WINDOWS_VERSION_LABELS[v]}
              </ChoiceRow>
            ))}
          </div>
        </section>
      )}

      {router && (
        <section>
          <GroupTitle hint="حماية الراوتر تغطي كل جهاز في البيت، لكنها لا تحجب تطبيقات بعينها. فعّلها مع حماية كل جهاز.">
            ما شركة الإنترنت عندك؟
          </GroupTitle>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {ROUTER_PROFILE_LIST.map((p) => (
              <ChoiceRow key={p.type} active={router === p.type} onClick={() => onRouter(p.type)} img={p.img}>
                {p.label}
              </ChoiceRow>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ── How many people ── */

export function PeopleStep({ count, onCount }: { count: number; onCount: (n: number) => void }) {
  const set = (n: number) => onCount(Math.max(1, Math.min(999, n)));
  const round =
    "flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition-colors hover:bg-brand-100 disabled:bg-ink-100 disabled:text-ink-300";
  return (
    <div className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-border sm:p-8">
      <div className="flex items-center justify-center gap-6 sm:gap-10">
        <button type="button" onClick={() => set(count - 1)} disabled={count <= 1} aria-label="إنقاص العدد" className={round}>
          <Minus className="size-6" strokeWidth={2.5} />
        </button>
        <p aria-live="polite" className="min-w-24 text-center">
          <span className="block text-6xl font-extrabold leading-none text-brand-800">{num(count)}</span>
          <span className="mt-2 block text-ink-600">{count === 1 ? "شخص واحد" : count === 2 ? "شخصان" : count <= 10 ? "أشخاص" : "شخصًا"}</span>
        </p>
        <button type="button" onClick={() => set(count + 1)} aria-label="زيادة العدد" className={round}>
          <Plus className="size-6" strokeWidth={2.5} />
        </button>
      </div>
      <div className="mt-7 grid grid-cols-5 gap-2">
        {[2, 3, 4, 5, 8].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={count === n}
            onClick={() => set(n)}
            className={cn(
              "min-h-12 rounded-xl text-lg font-bold transition-colors",
              count === n ? "bg-teal-600 text-white" : "bg-ink-100 text-ink-700 hover:bg-brand-100",
            )}
          >
            {num(n)}
          </button>
        ))}
      </div>
    </div>
  );
}
