"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ChevronLeft, Users as UsersIcon } from "lucide-react";
import { FilterTabs, NoMatch, SearchBox, SortSelect, useAddressState, usePaged } from "@/components/admin/list-tools";
import type { AdminUserRow } from "@/components/admin/types";
import { matcher } from "@/components/admin/words";
import { Avatar, Empty, Panel, PhoneText, Pill } from "@/components/app-ui/kit";

const SHOW: Record<string, (u: AdminUserRow) => boolean> = {
  all: () => true,
  active: (u) => u.protection?.group === "active",
  check: (u) => u.protection?.group === "check",
  off: (u) => u.protection?.group === "off",
  none: (u) => u.role === "user" && !u.protection,
  new: (u) => u.isNew,
  admins: (u) => u.role === "admin",
};
const SORTS: Record<string, (a: AdminUserRow, b: AdminUserRow) => number> = {
  newest: (a, b) => b.joinedAt - a.joinedAt,
  oldest: (a, b) => a.joinedAt - b.joinedAt,
  name: (a, b) => a.name.localeCompare(b.name, "ar"),
};
const DEFAULTS = { q: "", show: "all", sort: "newest" };

export function UsersTable({ users }: { users: AdminUserRow[] }) {
  const [{ q, show, sort }, set] = useAddressState(DEFAULTS);

  const found = useMemo(() => {
    const match = matcher(q);
    return users.filter((u) => match({ texts: [u.name], phones: [u.phone] }));
  }, [q, users]);
  const list = useMemo(
    () => found.filter(SHOW[show] ?? SHOW.all).sort(SORTS[sort] ?? SORTS.newest),
    [found, show, sort],
  );
  const page = usePaged(list, `${q}|${show}|${sort}`);
  const tab = (value: string, label: string) => ({ value, label, count: found.filter(SHOW[value]).length });

  return (
    <div className="space-y-4">
      <div className="flex gap-2.5">
        <SearchBox label="الاسم أو رقم الموبايل" value={q} onChange={(q) => set({ q })} className="min-w-0 flex-1 sm:max-w-md" />
        <SortSelect
          value={sort}
          onChange={(sort) => set({ sort })}
          items={[
            { value: "newest", label: "الأحدث" },
            { value: "oldest", label: "الأقدم" },
            { value: "name", label: "الاسم" },
          ]}
        />
      </div>
      <FilterTabs
        label="تصفية المستخدمين"
        value={SHOW[show] ? show : "all"}
        onChange={(show) => set({ show })}
        items={[
          tab("all", "الكل"),
          tab("active", "تعمل الآن"),
          tab("check", "تحتاج نظرة"),
          tab("off", "لم تُركّب"),
          tab("none", "بدون حماية"),
          tab("new", "جدد هذا الأسبوع"),
          tab("admins", "المديرون"),
        ]}
      />
      <Panel flush>
        {list.length === 0 ? (
          <NoMatch what="لا يوجد مستخدم بهذه المواصفات" onReset={() => set(DEFAULTS)} />
        ) : (
          <ul className="divide-y divide-border">
            {page.rows.map((u) => (
              <li key={u.id}>
                <UserLink u={u} />
              </li>
            ))}
          </ul>
        )}
        {page.more}
      </Panel>
    </div>
  );
}

/** The whole row opens the person. */
export function UserLink({ u }: { u: Pick<AdminUserRow, "id" | "name" | "phone" | "role" | "joined" | "protection"> }) {
  return (
    <Link
      href={`/admin/users/${u.id}`}
      className="group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-muted focus-visible:-outline-offset-2 sm:px-5"
    >
      <Avatar name={u.name} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-bold text-brand-800">{u.name}</span>
          {u.role === "admin" && (
            <Pill tone="info" dot={false}>
              مدير
            </Pill>
          )}
        </span>
        <span className="flex flex-col items-start gap-x-3 text-sm leading-6 text-ink-600 sm:flex-row">
          <PhoneText phone={u.phone} />
          <span>{u.joined}</span>
          {u.protection?.seen && <span>آخر نشاط {u.protection.seen}</span>}
        </span>
      </span>
      {u.protection ? <Pill tone={u.protection.tone}>{u.protection.label}</Pill> : u.role === "user" && <Pill dot={false}>بدون حماية</Pill>}
      <ChevronLeft className="hidden size-5 shrink-0 text-ink-400 transition-transform group-hover:-translate-x-0.5 sm:block" />
    </Link>
  );
}

export function UsersEmpty() {
  return (
    <Panel flush>
      <Empty icon={UsersIcon} title="لا يوجد مستخدمون بعد">
        يظهر هنا كل من ينشئ حسابًا من الموقع أو التطبيق.
      </Empty>
    </Panel>
  );
}
