import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, Download, Headset, LogOut, Smartphone, Trash2, TriangleAlert, type LucideIcon } from "lucide-react";
import { AppDownloadLink } from "@/components/app-download-link";
import { Avatar, Notice, PageHeader, Panel, PhoneText, Pill, btn, type Tone } from "@/components/app-ui/kit";
import { cairoDate, personName, protectionOf } from "@/components/dashboard/safety";
import { getCurrentUser } from "@/lib/auth";
import { logoutUser } from "@/lib/auth-actions";
import { isProtectionLive } from "@/lib/devices";
import { getDb } from "@/lib/prisma";
import { nowMs, timeSince } from "@/lib/protection-status";

export const metadata: Metadata = { title: "حسابي" };

/** Why the app says protection ended (Device.stoppedReason). */
const STOPPED: Record<string, string> = {
  user: "أُوقفت من التطبيق",
  revoked: "أُوقفت من إعدادات الموبايل",
  killed: "أغلق الموبايل التطبيق",
  error: "توقفت بسبب عطل",
};

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const db = getDb();
  const now = nowMs();

  // null: couldn't be read, which isn't the same as "none".
  const [account, devices, rows, deletion] = db
    ? await Promise.all([
        db.user.findUnique({ where: { id: user.id }, select: { name: true, phone: true, createdAt: true } }).catch(() => null),
        db.device.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: "desc" } }).catch(() => null),
        db.assessment
          .findMany({
            where: { userId: user.id, nextDnsId: { not: null } },
            select: { nextDnsId: true, beneficiaryName: true, profileName: true },
          })
          .catch(() => []),
        db.reviewRequest
          .findFirst({ where: { userId: user.id, kind: "delete", status: "pending" }, select: { id: true } })
          .catch(() => null),
      ])
    : [null, null, [], null];
  const names = new Map(rows.map((r) => [r.nextDnsId, personName(r)]));

  const phones = devices?.map((d) => {
    const live = isProtectionLive(d);
    const seen = timeSince(d.lastSeenAt?.toISOString() ?? null, now);
    const state: { tone: Tone; label: string; text: string } = live
      ? { tone: "good", label: "الحماية تعمل", text: `آخر تواصل ${seen}` }
      : d.vpnRunning || !d.lastSeenAt
        ? { tone: "wait", label: "لا يصلنا خبر منه", text: seen ? `آخر تواصل ${seen}. افتح التطبيق على الموبايل لنتأكد.` : "افتح التطبيق على الموبايل لنتأكد." }
        : { tone: "wait", label: "الحماية متوقفة", text: [STOPPED[d.stoppedReason ?? ""], seen && `آخر تواصل ${seen}`].filter(Boolean).join("، ") };
    const protects = d.nextDnsId ? names.get(d.nextDnsId) : undefined;
    return { id: d.id, model: [d.manufacturer && d.manufacturer[0].toUpperCase() + d.manufacturer.slice(1), d.model].filter(Boolean).join(" ") || "موبايل أندرويد", protects, ...state };
  });

  const phone = account?.phone ?? user.phone;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="حسابي" />
      <div className="space-y-5 sm:space-y-6">
        <Panel>
          <div className="flex items-center gap-4">
            <Avatar name={account?.name ?? user.name} className="size-14 text-xl" />
            <div className="min-w-0">
              <h2 className="break-words text-xl font-extrabold text-brand-800">{account?.name ?? user.name}</h2>
              <PhoneText phone={phone} className="mt-0.5" />
              {account && <p className="mt-0.5 text-sm text-ink-600">معنا منذ {cairoDate(account.createdAt, true)}</p>}
            </div>
          </div>
        </Panel>

        {deletion && (
          <Notice
            tone="wait"
            icon={Trash2}
            title="طلب حذف حسابك قيد المراجعة"
            action={
              <Link href="/account/delete" className={btn("outline")}>
                افتح الطلب
              </Link>
            }
          >
            حسابك وحمايتك كما هما حتى نرد عليك.
          </Notice>
        )}

        <Panel title="موبايلات عليها التطبيق" desc="الأجهزة التي ركّبت عليها الحماية من غير التطبيق لا تظهر هنا." flush>
          {!phones ? (
            <p className="flex items-center gap-2.5 border-t border-border px-5 py-5 text-sm text-ink-700">
              <TriangleAlert className="size-5 shrink-0 text-amber-800" />
              تعذّر تحميل موبايلاتك الآن. حدّث الصفحة بعد قليل.
            </p>
          ) : phones.length === 0 ? (
            <p className="border-t border-border px-5 py-5 text-sm leading-6 text-ink-600">
              لم يُفتح التطبيق بحسابك على أي موبايل بعد. نزّله ثم سجّل الدخول برقمك.
            </p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {phones.map((p) => (
                <li key={p.id} className="flex items-start gap-3.5 px-5 py-4">
                  <Smartphone className="mt-1 size-5 shrink-0 text-ink-500" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                      <bdi className="break-words font-bold text-brand-800">{p.model}</bdi>
                      <Pill tone={p.tone}>{p.label}</Pill>
                    </div>
                    {p.protects && <p className="mt-1 text-sm text-ink-700">{protectionOf(p.protects)}</p>}
                    {p.text && <p className="mt-1 text-sm leading-6 text-ink-600">{p.text}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel flush>
          <ul className="divide-y divide-border">
            <li>
              <AppDownloadLink className={ROW} iosChildren={<RowBody icon={Download} title="ركّب الحماية على الآيفون" text="خطوات تركيبها من الموبايل نفسه" />}>
                <RowBody icon={Download} title="نزّل تطبيق وقاية" text="لموبايلات أندرويد" />
              </AppDownloadLink>
            </li>
            <li>
              <Link href="/help" className={ROW}>
                <RowBody icon={Headset} title="اطلب المساعدة" text="نتواصل معك ونكمل التركيب معك" />
              </Link>
            </li>
            <li>
              <Link href="/account/delete" className={ROW}>
                <RowBody icon={Trash2} title="حذف الحساب" text="طلب نراجعه بأنفسنا قبل الحذف" />
              </Link>
            </li>
          </ul>
        </Panel>

        <form action={logoutUser}>
          <button type="submit" className={btn("outline", "w-full sm:w-auto")}>
            <LogOut className="size-4.5" />
            تسجيل الخروج
          </button>
          <p className="mt-2 text-sm text-ink-600">الحماية تبقى على أجهزتك بعد الخروج.</p>
        </form>
      </div>
    </div>
  );
}

const ROW = "flex min-h-16 items-center gap-3.5 px-5 py-3 transition-colors hover:bg-surface-muted";

function RowBody({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <>
      <Icon className="size-5 shrink-0 text-ink-500" />
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-brand-800">{title}</span>
        <span className="block text-sm leading-6 text-ink-600">{text}</span>
      </span>
      <ChevronLeft className="size-5 shrink-0 text-ink-400" />
    </>
  );
}
