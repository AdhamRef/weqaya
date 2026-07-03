import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  Compass,
  Headset,
  BookOpen,
  SlidersHorizontal,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { validateAnswers, encodeAnswers } from "@/lib/answers";
import { getProvider } from "@/lib/providers";
import { listProfiles } from "@/lib/nextdns-api";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "لوحتي" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const db = getDb();

  const rows =
    user && db
      ? await db.assessment
          .findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            take: 12,
          })
          .catch(() => [])
      : [];

  const latest = rows[0];
  const activated = rows.some((r) => r.activated);

  // Each saved assessment is a protection "profile" — labelled by its name so a
  // person's several profiles stay distinct.
  const profiles = rows.map((row) => {
    const answers = validateAnswers(row);
    return {
      id: row.id,
      nextDnsId: row.nextDnsId,
      name: row.profileName || getProvider(row.recommendedId)?.name || "توصية",
      provider: getProvider(row.recommendedId),
      token: answers ? encodeAnswers(answers) : null,
      isNextDns: Boolean(row.nextDnsId),
      activated: row.activated,
    };
  });
  const latestToken = profiles[0]?.token ?? null;

  // Admins (the NextDNS account owner) see *every* profile in the account so
  // they can configure any of them — including ones created directly in NextDNS.
  const nextDnsProfiles =
    user?.role === "admin" ? await listProfiles() : [];

  const status = activated
    ? {
        tone: "mint" as const,
        icon: ShieldCheck,
        title: "أنت محمي",
        text: "حمايتك مفعّلة. أحسنت — بيتك الرقمي أكثر أمانًا الآن.",
      }
    : latest
      ? {
          tone: "amber" as const,
          icon: ShieldAlert,
          title: "جاهز للتفعيل",
          text: "لديك توصية جاهزة. أكمل خطوة التفعيل لتصبح محميًا.",
        }
      : {
          tone: "brand" as const,
          icon: Compass,
          title: "لنبدأ رحلتك",
          text: "أجب عن بضعة أسئلة لنوصيك بأفضل حماية لعائلتك.",
        };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
          مرحبًا، {user?.name} 👋
        </h1>
        <p className="mt-1 text-ink-500">هذه نظرة سريعة على حالة حمايتك.</p>
      </div>

      {/* Status */}
      <div
        className={
          "flex flex-col items-start gap-5 rounded-3xl border p-7 shadow-soft sm:flex-row sm:items-center sm:justify-between " +
          (status.tone === "mint"
            ? "border-mint-200 bg-mint-50"
            : status.tone === "amber"
              ? "border-amber-200 bg-amber-50"
              : "border-brand-100 bg-white")
        }
      >
        <div className="flex items-center gap-4">
          <span
            className={
              "flex size-14 items-center justify-center rounded-2xl text-white shadow-soft " +
              (status.tone === "mint"
                ? "bg-mint-500"
                : status.tone === "amber"
                  ? "bg-amber-500"
                  : "bg-brand-500")
            }
          >
            <status.icon className="size-7" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-brand-800">{status.title}</h2>
            <p className="mt-0.5 text-ink-600">{status.text}</p>
          </div>
        </div>
        {!activated &&
          (latest && latestToken ? (
            <ButtonLink href={`/activate?a=${latestToken}`} className="group shrink-0">
              <ShieldCheck className="size-5" />
              أكمل التفعيل
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
            </ButtonLink>
          ) : (
            <ButtonLink href="/start" className="group shrink-0">
              ابدأ الآن
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
            </ButtonLink>
          ))}
      </div>

      {/* Protection profiles */}
      {profiles.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-extrabold text-brand-800">
            ملفات حمايتك
          </h2>
          <div className="space-y-3">
            {profiles.map((profile) => (
              <div
                key={profile.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-white p-5 shadow-soft"
              >
                <div className="flex items-center gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                    <ShieldCheck className="size-6" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-brand-800">
                        {profile.name}
                      </span>
                      {profile.isNextDns && (
                        <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700">
                          حماية مخصّصة
                        </span>
                      )}
                      {profile.activated && (
                        <span className="rounded-full bg-mint-100 px-2 py-0.5 text-xs font-bold text-mint-700">
                          مفعّل
                        </span>
                      )}
                    </div>
                    {profile.provider && (
                      <div className="mt-0.5 text-sm text-ink-400">
                        {profile.isNextDns
                          ? `أجهزتك على ملف مخصّص · الراوتر على ${profile.provider.name}`
                          : profile.provider.name}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {profile.isNextDns && profile.nextDnsId && (
                    <Link
                      href={`/dashboard/profiles/${profile.nextDnsId}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-4 py-2 text-sm font-bold text-teal-700 transition-colors hover:bg-teal-100"
                    >
                      <SlidersHorizontal className="size-4" />
                      الإعدادات
                    </Link>
                  )}
                  {profile.token && (
                    <>
                      <Link
                        href={`/result?a=${profile.token}`}
                        className="rounded-full bg-brand-50 px-4 py-2 text-sm font-bold text-brand-600 transition-colors hover:bg-brand-100"
                      >
                        عرض التفاصيل
                      </Link>
                      <Link
                        href={`/activate?a=${profile.token}`}
                        className="rounded-full bg-brand-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-600"
                      >
                        التفعيل
                      </Link>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All NextDNS account profiles (admins/owner) */}
      {nextDnsProfiles.length > 0 && (
        <div>
          <h2 className="mb-1 text-lg font-extrabold text-brand-800">
            كل ملفاتك على NextDNS
          </h2>
          <p className="mb-3 text-sm text-ink-500">
            جميع ملفات الحماية في حسابك على NextDNS — اضبط أيًّا منها مباشرة.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {nextDnsProfiles.map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/profiles/${p.id}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                    <ShieldCheck className="size-5" />
                  </span>
                  <div>
                    <div className="font-bold text-brand-800">{p.name}</div>
                    <code className="font-latin text-xs text-ink-400">{p.id}</code>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-teal-700">
                  <SlidersHorizontal className="size-4" />
                  اضبط
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div>
        <h2 className="mb-3 text-lg font-extrabold text-brand-800">إجراءات سريعة</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <ActionCard
            href="/start"
            icon={Compass}
            title="اختبار جديد"
            text="احصل على توصية جديدة بإجابات مختلفة."
          />
          <ActionCard
            href="/help"
            icon={Headset}
            title="اطلب المساعدة"
            text="دع فريقنا يكمل الإعداد نيابةً عنك."
          />
          <ActionCard
            href="/#faq"
            icon={BookOpen}
            title="مركز المساعدة"
            text="أدلة وأسئلة شائعة تجيب عن كل استفساراتك."
          />
        </div>
      </div>
    </div>
  );
}

function ActionCard({
  href,
  icon: Icon,
  title,
  text,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-3xl border border-border bg-white p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 transition-colors group-hover:bg-brand-500 group-hover:text-white">
        <Icon className="size-6" />
      </span>
      <h3 className="mt-4 font-extrabold text-brand-800">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-ink-500">{text}</p>
    </Link>
  );
}
