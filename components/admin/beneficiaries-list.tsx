"use client";

import { useMemo } from "react";
import Link from "next/link";
import { FilterTabs, NoMatch, SearchBox, useAddressState, usePaged } from "@/components/admin/list-tools";
import type { AdminBeneficiaryRow } from "@/components/admin/types";
import { greeting, matcher, protectionCount } from "@/components/admin/words";
import { Avatar, ContactButtons, Panel, PhoneText, Pill } from "@/components/app-ui/kit";

const SHOW: Record<string, (b: AdminBeneficiaryRow) => boolean> = {
  all: () => true,
  person: (b) => b.kind === "person",
  family: (b) => b.kind === "family",
  none: (b) => b.protections === 0,
};
const DEFAULTS = { q: "", show: "all" };

export function BeneficiariesList({ people }: { people: AdminBeneficiaryRow[] }) {
  const [{ q, show }, set] = useAddressState(DEFAULTS);
  const found = useMemo(() => {
    const match = matcher(q);
    return people.filter((b) => match({ texts: [b.name, b.owner?.name ?? null], phones: [b.phone, b.owner?.phone ?? ""] }));
  }, [q, people]);
  const list = found.filter(SHOW[show] ?? SHOW.all);
  const page = usePaged(list, `${q}|${show}`);
  const tab = (value: string, label: string) => ({ value, label, count: found.filter(SHOW[value]).length });

  return (
    <div className="space-y-4">
      <SearchBox
        label="اسم المستفيد أو المسؤول أو رقم أحدهما"
        value={q}
        onChange={(q) => set({ q })}
        className="sm:max-w-md"
      />
      <FilterTabs
        label="تصفية المستفيدين"
        value={SHOW[show] ? show : "all"}
        onChange={(show) => set({ show })}
        items={[tab("all", "الكل"), tab("person", "أشخاص"), tab("family", "عائلات"), tab("none", "بدون حماية")]}
      />
      <Panel flush>
        {list.length === 0 ? (
          <NoMatch what="لا يوجد مستفيد بهذه المواصفات" onReset={() => set(DEFAULTS)} />
        ) : (
          <ul className="divide-y divide-border">
            {page.rows.map((b) => {
              return (
                <li
                  key={b.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-4 sm:px-5 lg:gap-x-6 lg:grid-cols-[minmax(0,1.2fr)_9.5rem_minmax(0,1fr)_auto]"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar name={b.name} />
                    <div className="min-w-0">
                      <p className="font-bold leading-6 text-brand-800">{b.name}</p>
                      <p className="flex flex-wrap gap-x-3 text-sm text-ink-600">
                        <span>{b.kind === "family" ? "عائلة" : "شخص"}</span>
                        <PhoneText phone={b.phone} />
                      </p>
                      {b.notes && <p className="mt-1 text-sm leading-6 text-ink-600">{b.notes}</p>}
                    </div>
                  </div>
                  <div className="order-3 ps-14 lg:order-none lg:ps-0">
                    <Pill dot={false}>{protectionCount(b.protections)}</Pill>
                  </div>
                  <p className="order-2 col-span-2 min-w-0 ps-14 text-sm leading-6 text-ink-600 lg:order-none lg:col-span-1 lg:ps-0">
                    أضافه{" "}
                    {b.owner ? (
                      <Link href={`/admin/users/${b.owner.id}`} className="font-bold text-brand-600 hover:underline">
                        {b.owner.name}
                      </Link>
                    ) : (
                      "حساب محذوف"
                    )}
                    <span className="lg:block"> {b.added}</span>
                  </p>
                  <div className="order-1 flex gap-2 self-start lg:order-none lg:self-center">
                    <ContactButtons phone={b.phone} message={greeting(b.name)} compact />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {page.more}
      </Panel>
    </div>
  );
}
