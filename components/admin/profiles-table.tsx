"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Trash2,
  LayoutDashboard,
  SlidersHorizontal,
  Ban,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { deleteProfiles } from "@/app/admin/actions";
import { toast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { DeleteProfileButton } from "@/components/admin/delete-profile-button";
import { stateBadge, fmtDate, type AdminProfileRow } from "@/components/admin/types";
import { formatCount } from "@/lib/protection-status";
import { cn } from "@/lib/utils";

export function ProfilesTable({ profiles }: { profiles: AdminProfileRow[] }) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return profiles;
    return profiles.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.ownerName.toLowerCase().includes(needle) ||
        p.ownerPhone.toLowerCase().includes(needle) ||
        p.nextDnsId.toLowerCase().includes(needle),
    );
  }, [q, profiles]);

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((p) => selected.has(p.nextDnsId));

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) => {
      if (allVisibleSelected) {
        const next = new Set(prev);
        filtered.forEach((p) => next.delete(p.nextDnsId));
        return next;
      }
      return new Set([...prev, ...filtered.map((p) => p.nextDnsId)]);
    });
  }

  function runBulkDelete() {
    const ids = [...selected];
    start(async () => {
      const res = await deleteProfiles(ids);
      setConfirmOpen(false);
      if (res.deleted > 0) {
        toast(
          res.failed > 0
            ? `حُذف ${res.deleted} ملفًا، وتعذّر حذف ${res.failed}.`
            : `تم حذف ${res.deleted} ملف حماية.`,
        );
        setSelected(new Set());
        router.refresh();
      } else {
        toast("تعذّر حذف الملفات المحددة.");
      }
    });
  }

  const count = selected.size;

  return (
    <div className="rounded-3xl border border-border bg-white shadow-soft">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث بالاسم أو المالك أو المعرّف…"
            className="w-full rounded-xl border-2 border-border bg-surface-muted py-2.5 pe-4 ps-9 text-sm text-brand-800 outline-none transition-colors placeholder:text-ink-300 focus:border-teal-400 focus:bg-white"
          />
        </div>

        {count > 0 ? (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-red-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-600 active:scale-[0.98]"
          >
            <Trash2 className="size-4" />
            حذف المحدد (<span className="font-latin">{count}</span>)
          </button>
        ) : (
          <span className="text-sm font-bold text-ink-400">
            <span className="font-latin">{filtered.length}</span> ملف حماية
          </span>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="p-10 text-center text-sm text-ink-400">لا توجد ملفات مطابقة.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-215 text-right">
            <thead>
              <tr className="border-b border-border text-xs font-bold text-ink-400">
                <th className="w-10 px-4 py-3">
                  <Checkbox checked={allVisibleSelected} onChange={toggleAll} label="تحديد الكل" />
                </th>
                <th className="px-4 py-3 font-bold">الملف</th>
                <th className="px-4 py-3 font-bold">المالك</th>
                <th className="px-4 py-3 font-bold">الحالة</th>
                <th className="px-4 py-3 text-center font-bold">أجهزة</th>
                <th className="px-4 py-3 text-center font-bold">محجوبة (٢٤س)</th>
                <th className="px-4 py-3 font-bold">أُنشئ</th>
                <th className="px-4 py-3 font-bold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const badge = stateBadge(p.state, p.activated);
                const isSel = selected.has(p.nextDnsId);
                const dashHref = `/dashboard/profiles/${p.nextDnsId}`;
                return (
                  <tr
                    key={p.nextDnsId}
                    className={cn(
                      "border-b border-border/70 transition-colors last:border-0",
                      isSel ? "bg-brand-50/50" : "hover:bg-brand-50/30",
                    )}
                  >
                    <td className="px-4 py-3.5">
                      <Checkbox
                        checked={isSel}
                        onChange={() => toggle(p.nextDnsId)}
                        label={`تحديد ${p.name}`}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white",
                            p.state === "active"
                              ? "from-mint-400 to-teal-500"
                              : p.state === "stale"
                                ? "from-amber-400 to-amber-500"
                                : "from-brand-500 to-teal-400",
                          )}
                        >
                          <ShieldCheck className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <span className="block truncate font-bold text-brand-800">
                            {p.name}
                          </span>
                          {p.forWhom && (
                            <span className="block truncate text-[11px] font-bold text-ink-400">
                              لـ {p.forWhom}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/admin/users/${p.ownerId}`}
                        className="block min-w-0 hover:text-brand-600"
                      >
                        <span className="block truncate text-sm font-bold text-brand-700">
                          {p.ownerName}
                        </span>
                        <span className="block font-latin text-xs text-ink-400" dir="ltr">
                          {p.ownerPhone}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ring-1",
                          badge.cls,
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full", badge.dot)} />
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-latin font-bold text-brand-800">
                      {p.devices}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {p.blocked === null ? (
                        <span className="text-ink-300">—</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-latin font-bold text-brand-800">
                          {p.blocked > 0 && <Ban className="size-3.5 text-mint-500" />}
                          {formatCount(p.blocked)}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-sm text-ink-500">
                      {fmtDate(p.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={dashHref}
                          aria-label={`تحليلات ${p.name}`}
                          className="flex size-9 items-center justify-center rounded-xl border border-border bg-white text-brand-600 transition-colors hover:border-brand-200 hover:bg-brand-50"
                        >
                          <LayoutDashboard className="size-4" />
                        </Link>
                        <Link
                          href={`${dashHref}/settings`}
                          aria-label={`إعدادات ${p.name}`}
                          className="flex size-9 items-center justify-center rounded-xl border border-border bg-white text-brand-600 transition-colors hover:border-brand-200 hover:bg-brand-50"
                        >
                          <SlidersHorizontal className="size-4" />
                        </Link>
                        <DeleteProfileButton nextDnsId={p.nextDnsId} name={p.name} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        pending={pending}
        title={`حذف ${count} ملف حماية؟`}
        message={
          <>
            سيتم حذف <span className="font-bold text-brand-700">{count}</span> ملف حماية
            نهائيًا من NextDNS ومن سجلّاتنا، وتتوقّف الحماية على أجهزتها. لا يمكن
            التراجع عن هذا الإجراء.
          </>
        }
        confirmLabel={pending ? "جارٍ الحذف…" : "نعم، احذف المحدد"}
        onConfirm={runBulkDelete}
        onCancel={() => !pending && setConfirmOpen(false)}
      />
    </div>
  );
}

function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "flex size-5 items-center justify-center rounded-md border-2 transition-colors",
        checked
          ? "border-brand-500 bg-brand-500 text-white"
          : "border-ink-300 bg-white hover:border-brand-300",
      )}
    >
      {checked && (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none">
          <path
            d="M20 6 L9 17 L4 12"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
