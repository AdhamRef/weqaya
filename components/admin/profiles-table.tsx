"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChartNoAxesColumn, SlidersHorizontal, Trash2 } from "lucide-react";
import { deleteProfiles } from "@/app/admin/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { DeleteProfileButton } from "@/components/admin/delete-profile-button";
import { FilterTabs, NoMatch, SearchBox, useAddressState, usePaged } from "@/components/admin/list-tools";
import { coverage, profileState, type AdminProfileRow } from "@/components/admin/types";
import { counted, DEVICES, matcher, PROTECTIONS_AFTER } from "@/components/admin/words";
import { btn, iconBtn, num, Panel, PhoneText, Pill } from "@/components/app-ui/kit";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const GROUPS = [
  { value: "active", label: "تعمل الآن" },
  { value: "check", label: "راجع الجهاز" },
  { value: "off", label: "لم تُركّب" },
  { value: "unmeasured", label: "حالتها غير معروفة" },
];
const DEFAULTS = { q: "", state: "all" };
/** One line per protection on wide screens, a card everywhere else. */
const COLS = "xl:grid-cols-[2.75rem_minmax(0,1.3fr)_minmax(0,1.2fr)_10.5rem_5rem_6.5rem_9.5rem] xl:gap-x-4";
/** With its name on cards, an icon alone in the table. */
const ACTION = cn(iconBtn, "w-auto flex-1 gap-2 text-sm font-bold sm:max-w-36 xl:size-11 xl:flex-none");

export function ProfilesTable({ profiles }: { profiles: AdminProfileRow[] }) {
  const [{ q, state }, set] = useAddressState(DEFAULTS);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const found = useMemo(() => {
    const match = matcher(q);
    return profiles.filter((p) => match({ texts: [p.name, p.forWhom, p.ownerName, p.nextDnsId], phones: [p.ownerPhone] }));
  }, [q, profiles]);
  const list = GROUPS.some((g) => g.value === state) ? found.filter((p) => profileState(p).group === state) : found;
  const page = usePaged(list, `${q}|${state}`);
  const tabs = GROUPS.map((g) => ({ ...g, count: found.filter((p) => profileState(p).group === g.value).length })).filter(
    (g) => g.value !== "unmeasured" || g.count > 0 || state === "unmeasured",
  );

  // Only what still exists: a deleted one must not linger in the count.
  const chosen = profiles.filter((p) => picked.has(p.nextDnsId));
  // Only rows the reader can see, never the ones behind «اعرض المزيد».
  const allPicked = page.rows.length > 0 && page.rows.every((p) => picked.has(p.nextDnsId));
  const hidden = chosen.filter((p) => !page.rows.includes(p)).length;

  const pick = (ids: string[], on: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });

  function removeChosen() {
    setError(null);
    start(async () => {
      const res = await deleteProfiles(chosen.map((p) => p.nextDnsId)).catch(() => null);
      if (!res || res.deleted === 0) return setError("تعذّر حذف الحمايات المحددة، ولم يُحذف شيء. حاول مرة أخرى.");
      setAsking(false);
      setPicked(new Set());
      if (res.failed > 0) toast(`حُذفت ${num(res.deleted)}، وتعذّر حذف ${num(res.failed)}.`, "error");
      else toast(`تم حذف ${counted(res.deleted, PROTECTIONS_AFTER)}`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <SearchBox
        label="اسم الحماية أو صاحبها أو رقمه"
        value={q}
        onChange={(q) => set({ q })}
        className="sm:max-w-md"
      />
      <FilterTabs
        label="تصفية الحمايات"
        value={tabs.some((t) => t.value === state) ? state : "all"}
        onChange={(state) => set({ state })}
        items={[{ value: "all", label: "الكل", count: found.length }, ...tabs]}
      />

      <Panel flush>
        {list.length === 0 ? (
          <NoMatch what="لا توجد حماية بهذه المواصفات" onReset={() => set(DEFAULTS)} />
        ) : (
          <>
            <div className={cn("flex items-center border-b border-border bg-surface-muted px-2 text-sm font-bold text-ink-600 xl:grid xl:px-3", COLS)}>
              <Check
                checked={allPicked}
                onChange={(on) => pick(page.rows.map((p) => p.nextDnsId), on)}
                label="تحديد كل المعروض"
                text="تحديد الكل"
              />
              <span className="hidden xl:block">الحماية</span>
              <span className="hidden xl:block">صاحب الحساب</span>
              <span className="hidden xl:block">الحالة</span>
              <span className="hidden xl:block">الأجهزة</span>
              <span className="hidden leading-5 xl:block">محجوبة ٢٤ ساعة</span>
              <span className="hidden xl:block" />
            </div>
            <ul className="divide-y divide-border">
              {page.rows.map((p) => {
                const s = profileState(p);
                const on = picked.has(p.nextDnsId);
                const href = `/dashboard/profiles/${p.nextDnsId}`;
                return (
                  <li
                    key={p.id}
                    className={cn(
                      "grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-1 px-2 py-3 transition-colors xl:items-center xl:px-3",
                      COLS,
                      on ? "bg-brand-50" : "xl:hover:bg-surface-muted",
                    )}
                  >
                    <Check checked={on} onChange={(v) => pick([p.nextDnsId], v)} label={`تحديد ${p.name}، ${p.ownerName}`} />
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-1.5 pe-2 pt-2 xl:block xl:p-0">
                      <div className="min-w-0">
                        <Link href={href} className="font-bold leading-6 text-brand-800 hover:underline">
                          {p.name}
                        </Link>
                        <p className="text-sm leading-6 text-ink-600">
                          {coverage(p)}، <span className="whitespace-nowrap">{p.created}</span>
                        </p>
                      </div>
                      <span className="xl:hidden">
                        <Pill tone={s.tone}>{s.label}</Pill>
                      </span>
                    </div>
                    <div className="col-start-2 min-w-0 pe-2 pt-1 text-sm leading-6 xl:col-start-auto xl:p-0">
                      {p.ownerId ? (
                        <Link href={`/admin/users/${p.ownerId}`} className="font-bold text-brand-600 hover:underline">
                          {p.ownerName}
                        </Link>
                      ) : (
                        <span className="text-ink-600">بدون حساب</span>
                      )}{" "}
                      <PhoneText phone={p.ownerPhone} className="xl:block xl:w-fit" />
                    </div>
                    <div className="hidden xl:block">
                      <Pill tone={s.tone}>{s.label}</Pill>
                      {p.lastSeenLabel && s.group !== "active" && (
                        <span className="mt-1 block text-sm text-ink-600">{p.lastSeenLabel}</span>
                      )}
                    </div>
                    <p className="col-start-2 text-sm leading-6 text-ink-600 xl:hidden">
                      {[
                        counted(p.devices, DEVICES),
                        p.blocked ? `${num(p.blocked)} محجوبة في ٢٤ ساعة` : null,
                        p.lastSeenLabel && s.group !== "active" ? `آخر نشاط ${p.lastSeenLabel}` : null,
                      ]
                        .filter(Boolean)
                        .join("، ")}
                    </p>
                    <span className="hidden font-bold text-ink-700 xl:block">{num(p.devices)}</span>
                    <span className="hidden font-bold text-ink-700 xl:block">
                      {p.blocked === null ? <span className="font-normal text-ink-500">غير معروف</span> : num(p.blocked)}
                    </span>
                    <div className="col-start-2 mt-2.5 flex gap-2 pe-2 xl:col-start-auto xl:m-0 xl:justify-end xl:p-0">
                      <Link href={href} aria-label={`نشاط ${p.name}`} title="النشاط" className={ACTION}>
                        <ChartNoAxesColumn className="size-4.5" />
                        <span className="xl:hidden">النشاط</span>
                      </Link>
                      <Link href={`${href}/settings`} aria-label={`إعدادات ${p.name}`} title="الإعدادات" className={ACTION}>
                        <SlidersHorizontal className="size-4.5" />
                        <span className="xl:hidden">الإعدادات</span>
                      </Link>
                      <DeleteProfileButton nextDnsId={p.nextDnsId} name={p.name} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {page.more}
      </Panel>

      {chosen.length > 0 && (
        <>
          <div className="h-20" />
          <div className="fixed inset-e-0 mb-0 inset-s-(--app-side) bottom-(--app-bottom) z-30 border-t border-border bg-white/95 px-4 py-3 shadow-lift backdrop-blur sm:px-6 lg:px-10">
            <div className="mx-auto flex max-w-6xl items-center gap-2">
              <p role="status" className="min-w-0 flex-1 text-sm font-bold leading-5 text-brand-800">
                حدّدت {counted(chosen.length, PROTECTIONS_AFTER)}
                {hidden > 0 && <span className="block font-normal text-ink-600">منها {num(hidden)} خارج القائمة المعروضة</span>}
              </p>
              <button type="button" onClick={() => setPicked(new Set())} className={btn("outline", "px-3 sm:px-5")}>
                إلغاء التحديد
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setAsking(true);
                }}
                className={btn("danger", "px-4 sm:px-5")}
              >
                <Trash2 className="size-4.5" />
                حذف
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={asking}
        pending={pending}
        error={error}
        title={`حذف ${counted(chosen.length, PROTECTIONS_AFTER)}؟`}
        message={
          <>
            <p>تُحذف نهائيًا من NextDNS ومن سجلاتنا، وتتوقف الحماية على الأجهزة المرتبطة بها. لا يمكن التراجع.</p>
            <ul className="mt-3 max-h-48 list-disc overflow-y-auto ps-5 text-sm leading-7">
              {chosen.map((p) => (
                <li key={p.id}>
                  <span className="font-bold text-brand-800">{p.name}</span>، حساب {p.ownerName}
                </li>
              ))}
            </ul>
          </>
        }
        confirmLabel={pending ? "جارٍ الحذف…" : "احذف نهائيًا"}
        onConfirm={removeChosen}
        onCancel={() => setAsking(false)}
      />
    </div>
  );
}

/** A native checkbox with a full-size touch area. */
function Check({ checked, onChange, label, text }: { checked: boolean; onChange: (on: boolean) => void; label: string; text?: string }) {
  return (
    <label className="flex min-h-11 min-w-11 cursor-pointer items-center self-start ps-3 xl:self-center">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={label}
        className="size-5 cursor-pointer accent-brand-500"
      />
      {text && <span className="ms-2.5 xl:hidden">{text}</span>}
    </label>
  );
}
