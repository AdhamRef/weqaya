import Link from "next/link";
import { ChartNoAxesColumn, SlidersHorizontal } from "lucide-react";
import { DeleteProfileButton } from "@/components/admin/delete-profile-button";
import { coverage, profileState, type AdminProfileRow } from "@/components/admin/types";
import { counted, DEVICES } from "@/components/admin/words";
import { btn, num, Pill } from "@/components/app-ui/kit";

/** One protection as a row of a person's page. */
export function ProfileCard({ p }: { p: AdminProfileRow }) {
  const state = profileState(p);
  const href = `/dashboard/profiles/${p.nextDnsId}`;
  return (
    <div className="p-4 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-extrabold leading-7 text-brand-800">
            <Link href={href} className="hover:underline">
              {p.name}
            </Link>
          </h3>
          <p className="text-sm leading-6 text-ink-600">{profileFacts(p)}</p>
        </div>
        <Pill tone={state.tone}>{state.label}</Pill>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Link href={href} className={btn("soft", "flex-1 px-3 sm:flex-none sm:px-5")}>
          <ChartNoAxesColumn className="size-4.5" />
          النشاط
        </Link>
        <Link href={`${href}/settings`} className={btn("outline", "flex-1 px-3 sm:flex-none sm:px-5")}>
          <SlidersHorizontal className="size-4.5" />
          الإعدادات
        </Link>
        <span className="ms-auto">
          <DeleteProfileButton nextDnsId={p.nextDnsId} name={p.name} />
        </span>
      </div>
    </div>
  );
}

/** For whom, on how many devices, and the last sign of life. */
export function profileFacts(p: AdminProfileRow): string {
  return [
    coverage(p),
    counted(p.devices, DEVICES),
    p.lastSeenLabel ? `آخر نشاط ${p.lastSeenLabel}` : `أُنشئت ${p.created}`,
    p.blocked ? `${num(p.blocked)} محجوبة في ٢٤ ساعة` : null,
  ]
    .filter(Boolean)
    .join("، ");
}
