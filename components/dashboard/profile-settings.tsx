"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Plus, X, ShieldCheck } from "lucide-react";
import { APP_SERVICES } from "@/lib/nextdns";
import {
  PARENTAL_CATEGORIES,
  SECURITY_OPTIONS,
  PRIVACY_BLOCKLISTS,
  PRIVACY_NATIVES,
  type EditableSettings,
} from "@/lib/nextdns-settings";
import { saveNextDnsSettings } from "@/app/dashboard/profiles/[id]/actions";
import { cn } from "@/lib/utils";

type ArrayField = "categories" | "services" | "blocklists" | "natives";
type BoolField =
  | "safeSearch"
  | "youtubeRestrictedMode"
  | "blockBypass"
  | "disguisedTrackers"
  | "allowAffiliate";
type DomainField = "denylist" | "allowlist";

export function ProfileSettings({
  nextDnsId,
  initial,
}: {
  nextDnsId: string;
  initial: EditableSettings;
}) {
  const [s, setS] = useState<EditableSettings>(initial);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");

  function toggleArray(field: ArrayField, id: string) {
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
    setStatus("idle");
    setS((prev) => ({ ...prev, [field]: value }));
  }

  function toggleSecurity(id: string) {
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
      } catch {
        setStatus("error");
      }
    });
  }

  return (
    <div className="space-y-6 pb-28">
      <Section
        title="فئات المحتوى"
        desc="اختر الفئات التي تريد حجبها بالكامل على أجهزتك."
      >
        <ChipGrid>
          {PARENTAL_CATEGORIES.map((o) => (
            <Chip
              key={o.id}
              active={s.categories.includes(o.id)}
              onClick={() => toggleArray("categories", o.id)}
            >
              {o.label}
            </Chip>
          ))}
        </ChipGrid>
      </Section>

      <Section
        title="تطبيقات محدّدة"
        desc="احجب تطبيقات بعينها بغضّ النظر عن فئتها."
      >
        <ChipGrid>
          {APP_SERVICES.map((o) => (
            <Chip
              key={o.id}
              active={s.services.includes(o.id)}
              onClick={() => toggleArray("services", o.id)}
            >
              {o.label}
            </Chip>
          ))}
        </ChipGrid>
      </Section>

      <Section title="ضوابط عامة">
        <div className="space-y-3">
          <SwitchRow
            title="فرض البحث الآمن"
            desc="يخفي النتائج غير اللائقة من جوجل وبينج ويوتيوب."
            checked={s.safeSearch}
            onChange={(v) => setBool("safeSearch", v)}
          />
          <SwitchRow
            title="وضع يوتيوب المقيّد"
            desc="يخفي المحتوى الحسّاس على يوتيوب."
            checked={s.youtubeRestrictedMode}
            onChange={(v) => setBool("youtubeRestrictedMode", v)}
          />
          <SwitchRow
            title="منع وسائل التحايل"
            desc="يمنع تطبيقات VPN والبروكسي المستخدمة للالتفاف على الحجب."
            checked={s.blockBypass}
            onChange={(v) => setBool("blockBypass", v)}
          />
        </div>
      </Section>

      <Section
        title="الأمان"
        desc="حماية من البرمجيات الخبيثة والتصيّد والتهديدات."
      >
        <div className="space-y-3">
          {SECURITY_OPTIONS.map((o) => (
            <SwitchRow
              key={o.id}
              title={o.label}
              desc={o.description}
              checked={Boolean(s.security[o.id])}
              onChange={() => toggleSecurity(o.id)}
            />
          ))}
        </div>
      </Section>

      <Section
        title="الخصوصية"
        desc="حجب الإعلانات والمتتبّعات وتتبّع الأجهزة."
      >
        <p className="mb-2 text-sm font-bold text-brand-700">قوائم الحجب</p>
        <ChipGrid>
          {PRIVACY_BLOCKLISTS.map((o) => (
            <Chip
              key={o.id}
              active={s.blocklists.includes(o.id)}
              onClick={() => toggleArray("blocklists", o.id)}
            >
              {o.label}
            </Chip>
          ))}
        </ChipGrid>

        <p className="mb-2 mt-5 text-sm font-bold text-brand-700">
          حجب تتبّع الأجهزة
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

        <div className="mt-5 space-y-3">
          <SwitchRow
            title="حجب المتتبّعات المتخفّية"
            desc="منع المتتبّعات التي تتنكّر كنطاقات تابعة للموقع."
            checked={s.disguisedTrackers}
            onChange={(v) => setBool("disguisedTrackers", v)}
          />
          <SwitchRow
            title="السماح بروابط الإحالة"
            desc="عدم كسر روابط التسويق بالعمولة."
            checked={s.allowAffiliate}
            onChange={(v) => setBool("allowAffiliate", v)}
          />
        </div>
      </Section>

      <Section
        title="القائمة المحظورة"
        desc="نطاقات تُحجب دائمًا، مهما كانت الإعدادات الأخرى."
      >
        <DomainList
          items={s.denylist}
          onAdd={(d) => addDomain("denylist", d)}
          onRemove={(d) => removeDomain("denylist", d)}
        />
      </Section>

      <Section
        title="القائمة المسموحة"
        desc="نطاقات لا تُحجب أبدًا، حتى لو طابقت فئة محجوبة."
      >
        <DomainList
          items={s.allowlist}
          onAdd={(d) => addDomain("allowlist", d)}
          onRemove={(d) => removeDomain("allowlist", d)}
        />
      </Section>

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/40 glass">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <span className="text-sm font-bold">
            {status === "saved" ? (
              <span className="text-mint-700">✓ حُفظت التغييرات على NextDNS</span>
            ) : status === "error" ? (
              <span className="text-red-600">تعذّر حفظ بعض الإعدادات</span>
            ) : (
              <span className="text-ink-500">التغييرات تُطبّق على أجهزتك فورًا</span>
            )}
          </span>
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-full bg-brand-500 px-7 py-2.5 font-bold text-white shadow-soft transition-all hover:bg-brand-600 active:scale-[0.98] disabled:opacity-60"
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
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition-all",
        active
          ? "border-teal-400 bg-teal-400 text-white shadow-soft"
          : "border-border bg-white text-ink-600 hover:border-brand-200",
      )}
    >
      {active && <Check className="size-4" strokeWidth={3} />}
      {children}
    </button>
  );
}

function SwitchRow({
  title,
  desc,
  checked,
  onChange,
}: {
  title: string;
  desc?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={cn(
        "flex w-full items-center gap-4 rounded-2xl border-2 p-3.5 text-right transition-all",
        checked ? "border-teal-300 bg-teal-50/50" : "border-border bg-white hover:border-brand-200",
      )}
    >
      <span className="flex-1">
        <span className="block font-bold text-brand-800">{title}</span>
        {desc && <span className="mt-0.5 block text-sm text-ink-500">{desc}</span>}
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

function DomainList({
  items,
  onAdd,
  onRemove,
}: {
  items: string[];
  onAdd: (d: string) => void;
  onRemove: (d: string) => void;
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
          placeholder="example.com"
          className="w-full rounded-xl border-2 border-border bg-surface-muted px-4 py-2.5 text-brand-800 outline-none transition-colors placeholder:text-ink-300 focus:border-teal-400 focus:bg-white"
        />
        <button
          type="button"
          onClick={submit}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-600"
        >
          <Plus className="size-4" />
          أضف
        </button>
      </div>
      {items.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {items.map((d) => (
            <span
              key={d}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1.5 font-latin text-sm font-semibold text-brand-700"
            >
              {d}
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
