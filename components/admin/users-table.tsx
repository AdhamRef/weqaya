"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  ChevronLeft,
  Users as UsersIcon,
} from "lucide-react";
import { fmtDate, type AdminUserRow } from "@/components/admin/types";
import { cn } from "@/lib/utils";

export function UsersTable({ users }: { users: AdminUserRow[] }) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(needle) ||
        u.phone.toLowerCase().includes(needle),
    );
  }, [q, users]);

  return (
    <div className="rounded-3xl border border-border bg-white shadow-soft">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث بالاسم أو رقم الهاتف…"
            className="w-full rounded-xl border-2 border-border bg-surface-muted py-2.5 pe-4 ps-9 text-sm text-brand-800 outline-none transition-colors placeholder:text-ink-300 focus:border-teal-400 focus:bg-white"
          />
        </div>
        <span className="text-sm font-bold text-ink-400">
          <span className="font-latin">{filtered.length}</span> من{" "}
          <span className="font-latin">{users.length}</span> مستخدم
        </span>
      </div>

      {filtered.length === 0 ? (
        <p className="p-10 text-center text-sm text-ink-400">لا يوجد مستخدمون مطابقون.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 text-right">
            <thead>
              <tr className="border-b border-border text-xs font-bold text-ink-400">
                <Th>المستخدم</Th>
                <Th>الصلاحية</Th>
                <Th center>ملفات الحماية</Th>
                <Th center>مفعّلة</Th>
                <Th>انضمّ</Th>
                <Th> </Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr
                  key={u.id}
                  className="group border-b border-border/70 transition-colors last:border-0 hover:bg-brand-50/40"
                >
                  <td className="px-4 py-3.5">
                    <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-brand-500 to-teal-400 text-sm font-extrabold text-white">
                        {u.name.trim().charAt(0) || "؟"}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-brand-800">
                          {u.name}
                        </span>
                        <span className="block font-latin text-xs text-ink-400" dir="ltr">
                          {u.phone}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3.5">
                    {u.role === "admin" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-700">
                        <ShieldCheck className="size-3.5" />
                        مدير
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-bold text-ink-500">
                        مستخدم
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span className="font-latin text-lg font-extrabold text-brand-800">
                      {u.profiles}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={cn(
                        "font-latin text-lg font-extrabold",
                        u.activated > 0 ? "text-mint-600" : "text-ink-300",
                      )}
                    >
                      {u.activated}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-sm text-ink-500">
                    {fmtDate(u.createdAt)}
                  </td>
                  <td className="px-4 py-3.5">
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-bold text-brand-600 transition-colors hover:bg-brand-50"
                    >
                      عرض
                      <ChevronLeft className="size-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Th({ children, center }: { children: React.ReactNode; center?: boolean }) {
  return (
    <th className={cn("px-4 py-3 font-bold", center ? "text-center" : "text-right")}>
      {children}
    </th>
  );
}

/** Empty-state helper exported for reuse by the users page. */
export function UsersEmpty() {
  return (
    <div className="rounded-3xl border border-border bg-white p-12 text-center shadow-soft">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
        <UsersIcon className="size-7" />
      </span>
      <p className="mt-4 font-bold text-brand-800">لا يوجد مستخدمون بعد</p>
      <p className="mt-1 text-sm text-ink-500">سيظهر المستخدمون هنا بمجرد تسجيلهم.</p>
    </div>
  );
}
