import Link from "next/link";
import { ContactedButton } from "@/components/admin/contacted-button";
import { PhoneFacts } from "@/components/admin/phones";
import { audienceFor } from "@/components/admin/words";
import { ContactButtons, PhoneText, Pill } from "@/components/app-ui/kit";
import { deviceName } from "@/lib/device-stats";
import { ESSENTIAL_STEPS, followMessage, refusalOf, type FollowUp } from "@/lib/followup";
import { timeSince } from "@/lib/protection-status";

interface Owner {
  id: string;
  name: string;
  phone: string;
}

interface Protection {
  userId: string | null;
  nextDnsId: string | null;
  audience: string;
  beneficiaryName: string | null;
  profileName: string | null;
}

/** The people to write to, each with the message ready. */
export function FollowList({ list, owners, protections, now }: { list: FollowUp[]; owners: Map<string, Owner>; protections: Protection[]; now: number }) {
  return (
    <ul className="divide-y divide-border">
      {list.map((f) => {
        const owner = owners.get(f.phone.ownerId)!;
        const own = protections.find((p) => p.userId === owner.id && p.nextDnsId === f.phone.nextDnsId);
        const label = own?.beneficiaryName?.trim() || own?.profileName?.trim();
        const protection = label && label !== owner.name ? label : null;
        return (
          <li key={f.phone.deviceId} className="grid gap-x-10 gap-y-4 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                <h2 className="text-lg font-extrabold leading-7 text-brand-800">
                  <Link href={`/admin/users/${owner.id}`} className="hover:underline">
                    {owner.name}
                  </Link>
                </h2>
                {f.contacted && <Pill tone="good">تم التواصل</Pill>}
              </div>
              <p className="flex flex-wrap items-center gap-x-4 text-sm leading-6 text-ink-600">
                <PhoneText phone={owner.phone} />
                {own && <span>جهّزها {audienceFor(own.audience)}{protection && `: ${protection}`}</span>}
              </p>
              <p className="mt-1.5 font-bold leading-7 text-amber-800">{what(f, now)}</p>
              <div className="mt-2.5">
                <PhoneFacts phone={f.phone} now={now} />
              </div>
            </div>
            <div className="grid grid-cols-2 content-center gap-2">
              <ContactButtons phone={owner.phone} message={followMessage(owner.name, f, deviceName(f.phone), protection)} />
              <ContactedButton id={f.phone.id} name={owner.name} contacted={f.contacted} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function what(f: FollowUp, now: number): string {
  const since = timeSince(f.since.toISOString(), now) ?? "";
  switch (f.kind) {
    case "stopped":
      return `توقفت الحماية ${since}`;
    case "silent":
      return `آخر خبر وصلنا ${since}`;
    case "steps":
      return `بقي: ${f.phone.openSteps.flatMap((s) => ESSENTIAL_STEPS[s] ?? []).join("، ")}`;
    case "refused":
      return `حاول تشغيل الحماية ولم تبدأ: ${refusalOf(f.phone)?.what}`;
    case "never":
      return `فتح التطبيق ${since} ولم يشغّل الحماية`;
  }
}
