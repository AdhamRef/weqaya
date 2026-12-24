import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, TriangleAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { Notice, PageHeader, btn } from "@/components/app-ui/kit";
import { ProfileSettings } from "@/components/dashboard/profile-settings";
import { personName, protectionOf } from "@/components/dashboard/safety";
import { getNextDnsSettings } from "../actions";

export const metadata: Metadata = { title: "إعدادات الحماية" };

export default async function ProfileSettingsPage({
  params,
}: {
  // `id` is the NextDNS profile id.
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const isAdmin = user.role === "admin";

  const res = await getNextDnsSettings(id);
  const temporary = res.reason === "load-failed" || res.reason === "not-configured";
  const row = res.ok
    ? await getDb()
        ?.assessment.findFirst({
          where: isAdmin ? { nextDnsId: id } : { nextDnsId: id, userId: user.id },
          select: { beneficiaryName: true, profileName: true, user: { select: { name: true } } },
        })
        .catch(() => null)
    : null;
  const name = row?.beneficiaryName || row?.profileName || (isAdmin && row?.user?.name) || (row ? personName(row) : res.name);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="الإعدادات"
        desc={name && protectionOf(name)}
        back={
          res.ok || temporary
            ? { href: `/dashboard/profiles/${id}`, label: "تفاصيل الحماية" }
            : { href: "/dashboard", label: "حماياتي" }
        }
      />

      {res.ok && res.settings ? (
        <>
          <ProfileSettings
            nextDnsId={id}
            initial={res.settings}
            waitingAllowlist={res.pendingAllowlist}
            blocksLocked={res.blocksLocked}
            isAdmin={isAdmin}
            initialWaits={res.blockWaits}
            initialLocks={res.blockLocks}
          />
          <p className="mt-6 text-sm text-ink-600">
            رقم الحماية عند التواصل معنا:{" "}
            <code dir="ltr" className="font-latin font-bold text-ink-700">
              {id}
            </code>
          </p>
        </>
      ) : (
        <Notice
          tone="wait"
          icon={temporary ? TriangleAlert : Lock}
          title={temporary ? "تعذّر تحميل الإعدادات الآن" : "لا يمكنك فتح هذه الإعدادات"}
          action={
            <>
              {temporary && (
                <a href={`/dashboard/profiles/${id}/settings`} className={btn("outline")}>
                  حاول مرة أخرى
                </a>
              )}
              <Link href="/help" className={btn("outline")}>
                اطلب المساعدة
              </Link>
            </>
          }
        >
          {temporary
            ? "المشكلة عندنا، وليست في الأجهزة. ما تحجبه الآن لم يتغيّر."
            : "قد يكون الرابط غير صحيح، أو أنها تخص حسابًا آخر."}
        </Notice>
      )}
    </div>
  );
}
