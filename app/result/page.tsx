import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  X,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  Headset,
  Info,
} from "lucide-react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { recommend, bestProviderExcluding } from "@/lib/recommend";
import {
  needsNextDns,
  deriveNextDnsEndpoints,
  appLabels,
} from "@/lib/nextdns";
import {
  AUDIENCE_LABELS,
  BLOCK_LABELS,
  DEVICE_LABELS,
  RATING_DIMENSION_LABELS,
  type ProviderRatings,
  type ScoredProvider,
} from "@/lib/types";
import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";
import { CopyField } from "@/components/result/copy-field";
import { RatingBar } from "@/components/result/rating-bar";

export const metadata: Metadata = {
  title: "توصيتك الشخصية",
  description: "الحل الأمثل لحماية عائلتك، مختار خصيصًا بناءً على إجاباتك.",
};

export default async function ResultPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const token = typeof sp.a === "string" ? sp.a : undefined;
  const answers = decodeAnswers(token);

  if (!answers) return <EmptyState />;

  // Sign-up is required before the result: link the assessment to an account.
  if (!(await getCurrentUser())) redirect(`/register?a=${token}`);

  const rec = recommend(answers);
  const { top } = rec;
  const p = top.provider;
  const ratingOrder = ["protection", "privacy", "speed", "ease"] as const;

  // Personal-profile split: individual devices run the customized NextDNS
  // profile; the router runs the best unlimited public resolver.
  const useNextDns = needsNextDns(answers.block) && !!answers.nextDnsId;
  const endpoints =
    useNextDns && answers.nextDnsId
      ? deriveNextDnsEndpoints(answers.nextDnsId)
      : null;
  const routerProvider = useNextDns
    ? bestProviderExcluding(answers, "nextdns").provider
    : null;
  const chosenApps = appLabels(answers.apps ?? []);
  const hasRouter = answers.devices.includes("router");

  return (
    <>
      <ResultHeader />

      <main className="bg-aurora">
        <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
          {/* Intro */}
          <div className="text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/70 px-4 py-1.5 text-sm font-bold text-brand-600 shadow-soft">
              <Sparkles className="size-4 text-teal-400" />
              توصيتنا لك
            </span>
            <h1 className="mt-5 text-balance text-3xl font-extrabold leading-snug tracking-tight text-brand-800 sm:text-4xl">
              وجدنا الحل الأمثل لحماية{" "}
              <span className="text-gradient">
                {AUDIENCE_LABELS[answers.audience]}
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-lg text-ink-500">
              اخترناه بعناية بناءً على إجاباتك — وإليك السبب بكل شفافية.
            </p>
          </div>

          {/* Top pick card */}
          <div className="mt-10 overflow-hidden rounded-3xl border border-border bg-white shadow-card">
            <div className="relative border-b border-border bg-linear-to-l from-brand-500 to-teal-500 px-6 py-7 sm:px-9">
              <div className="pointer-events-none absolute inset-0 bg-grid opacity-20" aria-hidden />
              <div className="relative flex flex-wrap items-center justify-between gap-5">
                <div>
                  <div className="flex items-center gap-2 text-mint-200">
                    <ShieldCheck className="size-5" />
                    <span className="text-sm font-bold">الخيار الأفضل لك</span>
                  </div>
                  <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                    {p.name}
                  </h2>
                  <p className="font-latin text-sm text-brand-100">{p.vendor}</p>
                  <p className="mt-2 max-w-md text-pretty text-brand-50">
                    {p.tagline}
                  </p>
                </div>
                <MatchBadge percent={top.matchPercent} />
              </div>
            </div>

            <div className="grid gap-8 px-6 py-8 sm:px-9 lg:grid-cols-[1.2fr_1fr]">
              {/* Why + description */}
              <div>
                <p className="leading-8 text-ink-600">{p.description}</p>

                <h3 className="mt-7 flex items-center gap-2 text-lg font-extrabold text-brand-800">
                  <Sparkles className="size-5 text-teal-400" />
                  لماذا هذا الخيار لك بالذات؟
                </h3>
                <ul className="mt-4 space-y-3">
                  {rec.reasons.map((reason, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-mint-100 text-mint-700">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                      <span className="leading-7 text-ink-600">{reason}</span>
                    </li>
                  ))}
                </ul>

                {/* Pros / cons */}
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  <ProsCons title="مميزاته" items={p.pros} kind="pro" />
                  <ProsCons title="أمور تنتبه لها" items={p.cons} kind="con" />
                </div>
              </div>

              {/* Ratings */}
              <div className="rounded-2xl bg-surface-muted p-6">
                <h3 className="text-sm font-extrabold text-brand-800">
                  تقييمه عبر ما يهمك
                </h3>
                <div className="mt-5 space-y-4">
                  {ratingOrder.map((dim) => (
                    <RatingBar
                      key={dim}
                      label={RATING_DIMENSION_LABELS[dim as keyof ProviderRatings]}
                      value={p.ratings[dim as keyof ProviderRatings]}
                    />
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-5">
                  <Tag>{p.free ? "مجاني" : "مدفوع"}</Tag>
                  <Tag>
                    {p.requiresAccount ? "يحتاج حسابًا" : "بدون حساب"}
                  </Tag>
                  {p.customizable && <Tag>قابل للتخصيص</Tag>}
                </div>
              </div>
            </div>

            {/* Covered categories */}
            <div className="border-t border-border px-6 py-6 sm:px-9">
              <h3 className="text-sm font-bold text-ink-500">
                بالنسبة لما طلبت حجبه:
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {answers.block.map((cat) => {
                  const ok = top.covered.includes(cat);
                  return (
                    <span
                      key={cat}
                      className={
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold " +
                        (ok
                          ? "bg-mint-100 text-mint-700"
                          : "bg-ink-100 text-ink-500")
                      }
                    >
                      {ok ? (
                        <Check className="size-3.5" strokeWidth={3} />
                      ) : (
                        <X className="size-3.5" strokeWidth={3} />
                      )}
                      {BLOCK_LABELS[cat]}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Setup values */}
          {useNextDns && endpoints ? (
            <section id="setup" className="mt-8 scroll-mt-24 rounded-3xl border border-border bg-white p-6 shadow-soft sm:p-9">
              <h2 className="text-xl font-extrabold text-brand-800">
                جهّزنا لك ملف حماية مخصّصًا
              </h2>
              <p className="mt-2 text-ink-500">
                أنشأنا ملفًا يطبّق تمامًا ما اخترت حجبه
                {chosenApps.length > 0 ? (
                  <>
                    {" "}— بما في ذلك {chosenApps.join("، ")}
                  </>
                ) : null}
                . تستخدمه أجهزتك الشخصية عبر خطوات بسيطة في مرحلة التفعيل.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <CopyField label="معرّف ملفك (Configuration ID)" value={endpoints.id} />
                <CopyField label="اسم مضيف DNS الخاص (أندرويد)" value={endpoints.dot} />
                <CopyField label="عنوان الحماية IPv6 — الأساسي" value={endpoints.ipv6[0]} />
                <CopyField label="عنوان الحماية IPv6 — الاحتياطي" value={endpoints.ipv6[1]} />
                <div className="sm:col-span-2">
                  <CopyField label="DNS عبر HTTPS (DoH)" value={endpoints.doh} />
                </div>
              </div>

              {hasRouter && routerProvider && (
                <div className="mt-6 rounded-2xl border border-border bg-surface-muted p-5">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-brand-800">
                    <ShieldCheck className="size-4 text-teal-500" />
                    وللراوتر — {routerProvider.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-ink-500">
                    الراوتر يخدم كل المنزل بحجم استخدام كبير، لذا نستخدم له مزوّدًا
                    سريعًا بلا حدود بدل الملف المخصّص. أدخل هذين الرقمين في الراوتر:
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <CopyField label="الأساسي (IPv4)" value={routerProvider.ipv4[0]} />
                    <CopyField label="الاحتياطي (IPv4)" value={routerProvider.ipv4[1]} />
                  </div>
                </div>
              )}

              <p className="mt-5 flex items-start gap-2 rounded-2xl bg-brand-50 p-4 text-sm leading-6 text-brand-700">
                <Info className="mt-0.5 size-4 shrink-0" />
                <span>
                  اخترت الإعداد على: {answers.devices.map((d) => DEVICE_LABELS[d]).join("، ")}.
                  اضغط «سأفعّلها بنفسي» بالأسفل لدليل مصوّر خطوة بخطوة لكل جهاز.
                </span>
              </p>
            </section>
          ) : (
            <section id="setup" className="mt-8 scroll-mt-24 rounded-3xl border border-border bg-white p-6 shadow-soft sm:p-9">
              <h2 className="text-xl font-extrabold text-brand-800">
                إعداد الحماية — تحتاج هذه الأرقام فقط
              </h2>
              <p className="mt-2 text-ink-500">
                هذه هي عناوين DNS الخاصة بـ{p.name}. أدخلها مرة واحدة في جهازك أو
                الراوتر، وستعمل الحماية فورًا.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <CopyField label="العنوان الأساسي (IPv4)" value={p.ipv4[0]} />
                <CopyField label="العنوان الاحتياطي (IPv4)" value={p.ipv4[1]} />
                {p.ipv6 && (
                  <>
                    <CopyField label="الأساسي (IPv6)" value={p.ipv6[0]} />
                    <CopyField label="الاحتياطي (IPv6)" value={p.ipv6[1]} />
                  </>
                )}
              </div>
              {p.doh && (
                <div className="mt-3">
                  <CopyField label="DNS عبر HTTPS (DoH)" value={p.doh} />
                </div>
              )}
              <p className="mt-5 flex items-start gap-2 rounded-2xl bg-brand-50 p-4 text-sm leading-6 text-brand-700">
                <Info className="mt-0.5 size-4 shrink-0" />
                <span>
                  اخترت الإعداد على: {answers.devices.map((d) => DEVICE_LABELS[d]).join("، ")}.
                  أدلة الإعداد المصوّرة خطوة بخطوة لكل جهاز في الطريق ضمن مرحلة التفعيل الموجّه.
                </span>
              </p>
            </section>
          )}

          {/* Alternatives */}
          {rec.alternatives.length > 0 && (
            <section className="mt-12">
              <h2 className="text-center text-2xl font-extrabold text-brand-800">
                بدائل جيدة أيضًا
              </h2>
              <p className="mt-2 text-center text-ink-500">
                نؤمن بالشفافية — قارن بنفسك واختر ما يريحك.
              </p>
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                {rec.alternatives.map((alt) => (
                  <AlternativeCard
                    key={alt.provider.id}
                    alt={alt}
                    note={
                      rec.tradeoffs.find(
                        (t) => t.providerId === alt.provider.id,
                      )?.note
                    }
                  />
                ))}
              </div>
            </section>
          )}

          {/* Next step: activation */}
          <section className="mt-14 overflow-hidden rounded-3xl bg-brand-600 px-6 py-12 text-center shadow-lift sm:px-10">
            <h2 className="text-balance text-2xl font-extrabold text-white sm:text-3xl">
              أنت على بُعد خطوة واحدة من الحماية
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-pretty text-brand-100">
              كيف تحب أن تُفعّل الحماية؟ اختر ما يناسبك — ولن نتركك في منتصف الطريق.
            </p>
            <div className="mx-auto mt-8 grid max-w-2xl gap-4 sm:grid-cols-2">
              <Link
                href={`/activate?a=${token}`}
                className="group rounded-2xl bg-white/10 p-6 text-right ring-1 ring-white/20 transition-colors hover:bg-white/15"
              >
                <ShieldCheck className="size-8 text-mint-200" />
                <h3 className="mt-4 text-lg font-extrabold text-white">
                  سأفعّلها بنفسي
                </h3>
                <p className="mt-1 text-sm text-brand-100">
                  دليل مصوّر خطوة بخطوة لكل جهاز، مع تحقّق من نجاح الحماية.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-mint-200">
                  ابدأ التفعيل
                  <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                </span>
              </Link>
              <Link
                href={`/help?a=${token}`}
                className="group rounded-2xl bg-white/10 p-6 text-right ring-1 ring-white/20 transition-colors hover:bg-white/15"
              >
                <Headset className="size-8 text-mint-200" />
                <h3 className="mt-4 text-lg font-extrabold text-white">
                  أريد من يساعدني
                </h3>
                <p className="mt-1 text-sm text-brand-100">
                  اترك بياناتك وسيتولّى فريقنا إتمام الإعداد نيابةً عنك.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-mint-200">
                  اطلب المساعدة
                  <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                </span>
              </Link>
            </div>
            <div className="mt-8">
              <ButtonLink href="/start" variant="white" className="group">
                <RotateCcw className="size-4" />
                أعد الاختبار بإجابات مختلفة
              </ButtonLink>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

/* ── Pieces ───────────────────────────────────────── */

function ResultHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/40 glass">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <Link
          href="/start"
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
        >
          <RotateCcw className="size-4" />
          ابدأ من جديد
        </Link>
      </div>
    </header>
  );
}

function MatchBadge({ percent }: { percent: number }) {
  return (
    <div className="flex size-24 shrink-0 flex-col items-center justify-center rounded-full bg-white/15 ring-4 ring-white/25 backdrop-blur">
      <span className="font-latin text-3xl font-extrabold text-white">
        {percent}
        <span className="text-lg">%</span>
      </span>
      <span className="text-xs font-bold text-mint-200">توافق</span>
    </div>
  );
}

function ProsCons({
  title,
  items,
  kind,
}: {
  title: string;
  items: string[];
  kind: "pro" | "con";
}) {
  return (
    <div>
      <h4 className="text-sm font-extrabold text-brand-800">{title}</h4>
      <ul className="mt-3 space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm leading-6 text-ink-600">
            <span
              className={
                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full " +
                (kind === "pro"
                  ? "bg-mint-100 text-mint-700"
                  : "bg-amber-100 text-amber-700")
              }
            >
              {kind === "pro" ? (
                <Check className="size-3" strokeWidth={3} />
              ) : (
                <X className="size-3" strokeWidth={3} />
              )}
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-ink-600 ring-1 ring-border">
      {children}
    </span>
  );
}

function AlternativeCard({
  alt,
  note,
}: {
  alt: ScoredProvider;
  note?: string;
}) {
  const p = alt.provider;
  return (
    <div className="flex h-full flex-col rounded-3xl border border-border bg-white p-6 shadow-soft transition-shadow hover:shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-brand-800">{p.name}</h3>
          <p className="font-latin text-xs text-ink-400">{p.vendor}</p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 font-latin text-sm font-bold text-brand-600">
          {alt.matchPercent}%
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-ink-500">{p.tagline}</p>
      {note && (
        <p className="mt-4 rounded-2xl bg-surface-muted p-3 text-sm leading-6 text-ink-600">
          {note}
        </p>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
      <div className="flex size-20 items-center justify-center rounded-3xl bg-white shadow-lift">
        <ShieldCheck className="size-10 text-teal-500" />
      </div>
      <h1 className="mt-8 text-2xl font-extrabold text-brand-800">
        لنبدأ بالتعرف على وضعك أولًا
      </h1>
      <p className="mt-3 max-w-md text-ink-500">
        لعرض توصيتك الشخصية، نحتاج أولًا أن تجيب عن بضعة أسئلة بسيطة. لن يستغرق
        الأمر سوى دقائق.
      </p>
      <div className="mt-8">
        <ButtonLink href="/start" size="lg" className="group">
          <ShieldCheck className="size-5" />
          ابدأ الاختبار
          <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
        </ButtonLink>
      </div>
    </div>
  );
}
